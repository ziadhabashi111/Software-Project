'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  addAvailability,
  blockDates,
  liftBlock,
  removeAvailability,
  updateAvailability,
} from '@/lib/api/hotels';
import { formatDate } from '@/lib/format';
import type { DateRange, ModeratorRoom, RoomRange } from '@/lib/types/hotels';
import { DateRangeForm } from './DateRangeForm';
import { errorMessage, sectionClassName } from './shared';

/** The message for a refused range change, by the backend's `code`. */
function rangeError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'AVAILABILITY_IN_USE') {
      return 'A reservation or a live hold uses some of these nights, so they must stay bookable.';
    }
    if (error.code === 'ROOM_RESERVED') {
      return 'A reservation or a live hold overlaps these dates, so they cannot be blocked.';
    }
  }
  return errorMessage(error);
}

const rangeText = (r: DateRange) =>
  r.from === r.to ? formatDate(r.from) : `${formatDate(r.from)} – ${formatDate(r.to)}`;

/**
 * HTL-04, HTL-05, HTL-06 for one room: the bookable date ranges (add, change,
 * remove) and the blocked ranges (block, lift). The lists come from the server
 * page; after each change the page is re-rendered with the room's new ranges.
 */
export function RoomAvailability({
  hotelId,
  room,
}: {
  hotelId: string;
  room: ModeratorRoom;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<RoomRange | null>(null);
  const [busy, setBusy] = useState(false);

  /** Runs a change; returns null on success or the error for the form to show. */
  async function run(
    change: () => Promise<unknown>,
    success: string,
  ): Promise<{ message: string; error: unknown } | null> {
    try {
      await change();
      toast.show(success, 'success');
      router.refresh();
      return null;
    } catch (error) {
      return { message: rangeError(error), error };
    }
  }

  async function confirmRemove() {
    if (!removing) return;
    setBusy(true);
    const failed = await run(
      () => removeAvailability(hotelId, room.id, removing.id),
      'Bookable range removed.',
    );
    setBusy(false);
    setRemoving(null);
    if (failed) toast.show(failed.message, 'danger');
  }

  async function lift(block: RoomRange) {
    setBusy(true);
    const failed = await run(
      () => liftBlock(hotelId, room.id, block.id),
      'Block lifted: those nights can be booked again.',
    );
    setBusy(false);
    if (failed) toast.show(failed.message, 'danger');
  }

  return (
    <article id={`room-${room.id}`} aria-labelledby={`room-${room.id}-title`} className={sectionClassName}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`room-${room.id}-title`} className="text-base font-semibold text-ink">
          Room {room.name}
          {room.type && <span className="font-normal text-ink-muted"> · {room.type}</span>}
        </h2>
        {!room.isActive && <Badge tone="neutral">Deactivated</Badge>}
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby={`room-${room.id}-open`}>
          <h3 id={`room-${room.id}-open`} className="text-sm font-semibold text-ink">
            Bookable dates
          </h3>
          {room.availability.length === 0 ? (
            <p className="mt-1 text-sm text-ink-muted">
              None yet. Travellers cannot book this room until you add a range.
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {room.availability.map((range) => (
                <li key={range.id} className="rounded-md border border-border p-2 text-sm">
                  {editing === range.id ? (
                    <DateRangeForm
                      idPrefix={`edit-${range.id}`}
                      initial={range}
                      submitLabel="Save"
                      onCancel={() => setEditing(null)}
                      onSubmit={async (next) => {
                        const failed = await run(
                          () => updateAvailability(hotelId, room.id, range.id, next),
                          'Bookable range changed.',
                        );
                        if (!failed) setEditing(null);
                        return failed;
                      }}
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-ink">{rangeText(range)}</span>
                      <span className="flex gap-1">
                        <Button variant="ghost" onClick={() => setEditing(range.id)} disabled={busy}>
                          Change
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-danger"
                          onClick={() => setRemoving(range)}
                          disabled={busy}
                        >
                          Remove
                        </Button>
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3">
            <p className="mb-1 text-xs text-ink-muted">Add a bookable range (must not overlap another)</p>
            <DateRangeForm
              idPrefix={`add-${room.id}`}
              submitLabel="Add"
              onSubmit={(range) =>
                run(() => addAvailability(hotelId, room.id, range), 'Bookable range added.')
              }
            />
          </div>
        </section>

        <section aria-labelledby={`room-${room.id}-blocked`}>
          <h3 id={`room-${room.id}-blocked`} className="text-sm font-semibold text-ink">
            Blocked dates
          </h3>
          {room.blocked.length === 0 ? (
            <p className="mt-1 text-sm text-ink-muted">No blocked dates.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {room.blocked.map((block) => (
                <li
                  key={block.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2 text-sm"
                >
                  <span className="text-ink">{rangeText(block)}</span>
                  <Button variant="ghost" onClick={() => void lift(block)} disabled={busy}>
                    Lift block
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3">
            <p className="mb-1 text-xs text-ink-muted">
              Block dates (for example maintenance); reserved nights cannot be blocked
            </p>
            <DateRangeForm
              idPrefix={`block-${room.id}`}
              submitLabel="Block"
              onSubmit={(range) =>
                run(() => blockDates(hotelId, room.id, range), 'Dates blocked.')
              }
            />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={removing !== null}
        title="Remove this bookable range?"
        confirmLabel="Remove range"
        busy={busy}
        onConfirm={() => void confirmRemove()}
        onCancel={() => setRemoving(null)}
      >
        {removing &&
          `Room ${room.name} will no longer be bookable from ${rangeText(removing)}. Nights already reserved cannot be removed.`}
      </ConfirmDialog>
    </article>
  );
}