'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  deactivateRoom,
  deleteRoom,
  reactivateRoom,
} from '@/lib/api/hotels';
import { formatMoney } from '@/lib/format';
import type { ModeratorRoom } from '@/lib/types/hotels';
import { RoomForm } from './RoomForm';
import { errorMessage, linkClassName, sectionClassName } from './shared';

type Pending = { action: 'deactivate' | 'delete'; room: ModeratorRoom } | null;

/** The message for a refused room action, by the backend's `code`. */
function actionError(error: unknown, action: 'deactivate' | 'delete'): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'ROOM_RESERVED') {
      return 'This room is reserved tonight or later, so it cannot be deactivated yet.';
    }
    if (error.code === 'ROOM_HAS_RESERVATIONS') {
      return 'This room has been reserved before, so it cannot be deleted. Deactivate it instead.';
    }
  }
  return action === 'delete'
    ? `Could not delete the room. ${errorMessage(error)}`
    : `Could not deactivate the room. ${errorMessage(error)}`;
}

/** HTL-03, HTL-05, HTL-06: add, edit, deactivate, reactivate and delete rooms. */
export function RoomsManager({
  hotelId,
  rooms,
  total,
}: {
  hotelId: string;
  rooms: ModeratorRoom[];
  total: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function confirmPending() {
    if (!pending) return;
    const { action, room } = pending;
    setBusy(room.id);
    try {
      if (action === 'delete') {
        await deleteRoom(hotelId, room.id);
        toast.show(`Room ${room.name} deleted.`, 'success');
      } else {
        await deactivateRoom(hotelId, room.id);
        toast.show(`Room ${room.name} deactivated.`, 'success');
      }
      setPending(null);
      router.refresh();
    } catch (error) {
      setPending(null);
      toast.show(actionError(error, action), 'danger');
    } finally {
      setBusy(null);
    }
  }

  async function reactivate(room: ModeratorRoom) {
    setBusy(room.id);
    try {
      await reactivateRoom(hotelId, room.id);
      toast.show(`Room ${room.name} is active again.`, 'success');
      router.refresh();
    } catch (error) {
      toast.show(`Could not reactivate the room. ${errorMessage(error)}`, 'danger');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="mb-4">
        {adding ? (
          <div className={sectionClassName}>
            <h2 className="mb-3 text-lg font-semibold text-ink">New room</h2>
            <RoomForm hotelId={hotelId} onDone={() => setAdding(false)} />
          </div>
        ) : (
          <Button onClick={() => setAdding(true)}>Add room</Button>
        )}
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          title={total === 0 ? 'No rooms yet' : 'No rooms on this page'}
          message={
            total === 0
              ? 'Add your first room, then give it availability so travellers can book it.'
              : 'Go back to the first page.'
          }
        />
      ) : (
        <>
          <p className="mb-2 text-sm text-ink-muted">
            {total} room{total === 1 ? '' : 's'}
          </p>
          <ul className="flex flex-col gap-3">
            {rooms.map((room) => (
              <li key={room.id} className={sectionClassName}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      Room {room.name}
                      {room.type && (
                        <span className="font-normal text-ink-muted"> · {room.type}</span>
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {room.beds} bed{room.beds === 1 ? '' : 's'} · up to{' '}
                      {room.maxOccupancy} guest{room.maxOccupancy === 1 ? '' : 's'} ·{' '}
                      {formatMoney(room.pricePerNight)} a night
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {room.availability.length === 0 ? (
                        <>
                          Not bookable yet:{' '}
                          <Link
                            href={`/hotel-moderator/availability#room-${room.id}`}
                            className={linkClassName}
                          >
                            add availability
                          </Link>
                        </>
                      ) : (
                        `${room.availability.length} bookable range${room.availability.length === 1 ? '' : 's'}, ${room.blocked.length} blocked`
                      )}
                    </p>
                  </div>
                  <Badge tone={room.isActive ? 'success' : 'neutral'}>
                    {room.isActive ? 'Active' : 'Deactivated'}
                  </Badge>
                </div>

                {editing === room.id ? (
                  <div className="mt-4 border-t border-border pt-4">
                    <RoomForm hotelId={hotelId} room={room} onDone={() => setEditing(null)} />
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setEditing(room.id)}>
                      Edit
                    </Button>
                    {room.isActive ? (
                      <Button
                        variant="secondary"
                        busy={busy === room.id}
                        onClick={() => setPending({ action: 'deactivate', room })}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        busy={busy === room.id}
                        onClick={() => void reactivate(room)}
                      >
                        Reactivate
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="text-danger"
                      disabled={busy === room.id}
                      onClick={() => setPending({ action: 'delete', room })}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.action === 'delete'
            ? `Delete room ${pending.room.name}?`
            : `Deactivate room ${pending?.room.name ?? ''}?`
        }
        confirmLabel={pending?.action === 'delete' ? 'Delete room' : 'Deactivate room'}
        busy={busy !== null}
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      >
        {pending?.action === 'delete'
          ? 'The room and its date ranges are removed for good. Only a room that was never reserved can be deleted.'
          : 'The room disappears from search and cannot be booked until you reactivate it. Existing past reservations are kept.'}
      </ConfirmDialog>
    </>
  );
}