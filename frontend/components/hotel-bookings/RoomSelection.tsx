'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName, FormField } from '@/components/ui/FormField';
import { ApiRequestError } from '@/lib/api';
import { holdHotelRooms } from '@/lib/api/hotel-bookings';
import { useAuth } from '@/lib/auth';
import { formatDate, formatMoney } from '@/lib/format';
import { loginHref } from '@/lib/routes';
import {
  HOTEL_PRICE_CURRENCY,
  MAX_CHILD_AGE,
  type AvailableRoom,
  type AvailableRooms,
  type RoomGuests,
} from '@/lib/types/hotel-bookings';
import { errorCode, errorMessage, fieldMessages } from './api-error';
import {
  CancellationPolicy,
  guestsLabel,
  linkClassName,
  nightsLabel,
  Notice,
  Panel,
  roomLabel,
  sectionTitleClassName,
} from './Parts';

interface Draft {
  adults: number;
  childrenAges: number[];
}

interface Problem {
  message: string;
  action?: 'login' | 'search';
}

const AGES = Array.from({ length: MAX_CHILD_AGE + 1 }, (_, age) => age);
const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Field-level checks before asking the backend (hints only; GEN-02). */
function validate(
  chosen: { room: AvailableRoom; draft: Draft }[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (chosen.length === 0) {
    errors.rooms = 'Choose at least one room';
    return errors;
  }
  if (!chosen.some(({ draft }) => draft.adults > 0)) {
    errors.rooms = 'A reservation needs at least one adult';
  }
  for (const { room, draft } of chosen) {
    const guests = draft.adults + draft.childrenAges.length;
    if (guests === 0) errors[room.id] = 'Every room needs at least one guest';
    else if (guests > room.maxOccupancy) {
      errors[room.id] = `This room sleeps at most ${room.maxOccupancy} guests`;
    }
  }
  return errors;
}

/**
 * HTL-16, HTL-18: choose rooms, put guests in each, check the summary, then
 * hold every room for 10 minutes in one all-or-nothing request. The rooms
 * come from the server; this part runs in the browser for the form.
 */
export function RoomSelection({
  hotel,
  available,
  returnTo,
}: {
  hotel: {
    id: string;
    name: string;
    checkInTime: string;
    checkOutTime: string;
    cancellationPolicy: { daysBefore: number; refundPercent: number }[];
  };
  available: AvailableRooms;
  /** This page's own URL, to come back to after logging in (ACC-10). */
  returnTo: string;
}) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);

  const chosen = available.rooms
    .filter((room) => drafts[room.id])
    .map((room) => ({ room, draft: drafts[room.id] }));
  const total = chosen.reduce((sum, { room }) => sum + room.totalPrice, 0);
  const adults = chosen.reduce((sum, { draft }) => sum + draft.adults, 0);
  const children = chosen.reduce(
    (sum, { draft }) => sum + draft.childrenAges.length,
    0,
  );

  function toggle(room: AvailableRoom, on: boolean) {
    setDrafts((all) => {
      const next = { ...all };
      if (on) next[room.id] = { adults: 1, childrenAges: [] };
      else delete next[room.id];
      return next;
    });
    setErrors({});
  }

  function update(roomId: string, change: Partial<Draft>) {
    setDrafts((all) => ({ ...all, [roomId]: { ...all[roomId], ...change } }));
  }

  function setChildren(roomId: string, count: number) {
    const ages = drafts[roomId].childrenAges;
    update(roomId, {
      childrenAges:
        count <= ages.length
          ? ages.slice(0, count)
          : [...ages, ...Array<number>(count - ages.length).fill(0)],
    });
  }

  /** Puts backend field errors (`rooms.<i>...`) on the room they belong to. */
  function fieldErrorsByRoom(error: unknown, sent: RoomGuests[]) {
    const found: Record<string, string> = {};
    for (const [field, message] of Object.entries(fieldMessages(error))) {
      const match = /^rooms\.(\d+)/.exec(field);
      const room = match ? sent[Number(match[1])] : undefined;
      found[room ? room.roomId : field === 'rooms' ? 'rooms' : 'form'] =
        message;
    }
    return found;
  }

  function fail(error: unknown, sent: RoomGuests[]) {
    const status = error instanceof ApiRequestError ? error.status : 0;
    const code = errorCode(error);
    const fields = fieldErrorsByRoom(error, sent);
    setErrors(fields);
    if (status === 401) {
      setProblem({ message: 'Log in to book this hotel.', action: 'login' });
    } else if (code === 'EMAIL_NOT_VERIFIED') {
      setProblem({
        message:
          'Verify your email address before booking. Check your inbox for the link.',
      });
    } else if (status === 403) {
      setProblem({ message: 'Only traveller accounts can book hotels.' });
    } else if (code === 'ROOMS_UNAVAILABLE' || code === 'ROOM_NOT_AVAILABLE') {
      setProblem({
        message:
          'Someone else just booked one of these rooms. The list below is updated: choose again.',
      });
      setDrafts({});
      router.refresh();
    } else if (
      code === 'CHECK_IN_IN_PAST' ||
      code === 'CHECK_OUT_NOT_AFTER_CHECK_IN' ||
      code === 'STAY_TOO_LONG' ||
      status === 404
    ) {
      setProblem({ message: errorMessage(error), action: 'search' });
    } else if (Object.keys(fields).length > 0) {
      setProblem({ message: 'Please fix the highlighted rooms.' });
    } else {
      setProblem({ message: errorMessage(error) });
    }
  }

  async function hold(event: React.FormEvent) {
    event.preventDefault();
    const found = validate(chosen);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setProblem({ message: 'Please fix the highlighted rooms.' });
      return;
    }
    const rooms: RoomGuests[] = chosen.map(({ room, draft }) => ({
      roomId: room.id,
      adults: draft.adults,
      childrenAges: draft.childrenAges,
    }));
    setBusy(true);
    setProblem(null);
    try {
      const reservation = await holdHotelRooms({
        hotelId: hotel.id,
        checkIn: available.checkIn,
        checkOut: available.checkOut,
        rooms,
      });
      router.push(`/hotels/book/${reservation.id}`);
    } catch (error) {
      fail(error, rooms);
      setBusy(false);
    }
  }

  // Said up front, so nobody fills in the form only to be stopped at the end.
  const blocked: Problem | null = authLoading
    ? null
    : !user
      ? { message: 'Log in to book this hotel.', action: 'login' }
      : user.role !== 'user'
        ? { message: 'Only traveller accounts can book hotels.' }
        : !user.emailVerified
          ? {
              message:
                'Verify your email address before booking. Check your inbox for the link.',
            }
          : null;
  const shown = problem ?? blocked;

  return (
    <form onSubmit={hold} noValidate className="mt-6 space-y-4">
      <h2 className={sectionTitleClassName}>Choose your rooms</h2>
      <p className="text-sm text-ink-muted">
        {formatDate(available.checkIn)} to {formatDate(available.checkOut)},{' '}
        {nightsLabel(available.nights)}. Choose one or more rooms and say who
        sleeps in each.
      </p>
      {errors.rooms && <Notice tone="danger">{errors.rooms}</Notice>}

      <ul className="m-0 list-none space-y-3 p-0">
        {available.rooms.map((room) => {
          const draft = drafts[room.id];
          const id = (field: string) => `room-${room.id}-${field}`;
          const maxChildren = draft ? room.maxOccupancy - draft.adults : 0;
          return (
            <li
              key={room.id}
              className="rounded-lg border border-border bg-surface p-4"
            >
              <label
                htmlFor={id('pick')}
                className="flex items-start gap-3 text-sm text-ink"
              >
                <input
                  id={id('pick')}
                  type="checkbox"
                  className="mt-1"
                  checked={Boolean(draft)}
                  disabled={busy}
                  onChange={(e) => toggle(room, e.target.checked)}
                />
                <span className="flex-1">
                  <span className="block font-semibold">{roomLabel(room)}</span>
                  <span className="block text-ink-muted">
                    {room.beds} bed(s), sleeps up to {room.maxOccupancy}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-semibold">
                    {formatMoney(room.totalPrice, HOTEL_PRICE_CURRENCY)}
                  </span>
                  <span className="block text-ink-muted">
                    {formatMoney(room.pricePerNight, HOTEL_PRICE_CURRENCY)} per
                    night
                  </span>
                </span>
              </label>

              {draft && (
                <fieldset className="mt-4 border-t border-border pt-4">
                  <legend className="sr-only">
                    Guests in {roomLabel(room)}
                  </legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label="Adults" htmlFor={id('adults')} required>
                      <select
                        id={id('adults')}
                        className={fieldInputClassName}
                        value={draft.adults}
                        disabled={busy}
                        onChange={(e) => {
                          const adultsNow = Number(e.target.value);
                          update(room.id, {
                            adults: adultsNow,
                            childrenAges: draft.childrenAges.slice(
                              0,
                              room.maxOccupancy - adultsNow,
                            ),
                          });
                        }}
                      >
                        {range(0, room.maxOccupancy).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField
                      label="Children"
                      htmlFor={id('children')}
                      hint="Aged 0 to 17"
                    >
                      <select
                        id={id('children')}
                        className={fieldInputClassName}
                        value={draft.childrenAges.length}
                        disabled={busy || maxChildren <= 0}
                        onChange={(e) =>
                          setChildren(room.id, Number(e.target.value))
                        }
                      >
                        {range(0, Math.max(0, maxChildren)).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    {draft.childrenAges.map((age, i) => (
                      <FormField
                        key={i}
                        label={`Age of child ${i + 1}`}
                        htmlFor={id(`age-${i}`)}
                        required
                      >
                        <select
                          id={id(`age-${i}`)}
                          className={fieldInputClassName}
                          value={age}
                          disabled={busy}
                          onChange={(e) =>
                            update(room.id, {
                              childrenAges: draft.childrenAges.map((a, j) =>
                                j === i ? Number(e.target.value) : a,
                              ),
                            })
                          }
                        >
                          {AGES.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    ))}
                  </div>
                  {errors[room.id] && (
                    <p role="alert" className="mt-2 text-sm text-danger">
                      {errors[room.id]}
                    </p>
                  )}
                </fieldset>
              )}
            </li>
          );
        })}
      </ul>

      <Panel title="Your booking">
        {chosen.length === 0 ? (
          <p>No rooms chosen yet.</p>
        ) : (
          <>
            <ul className="list-disc pl-5">
              {chosen.map(({ room, draft }) => (
                <li key={room.id}>
                  {roomLabel(room)}:{' '}
                  {guestsLabel(draft.adults, draft.childrenAges.length)},{' '}
                  {formatMoney(room.totalPrice, HOTEL_PRICE_CURRENCY)}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              {guestsLabel(adults, children)} in{' '}
              {chosen.length === 1 ? '1 room' : `${chosen.length} rooms`} for{' '}
              {nightsLabel(available.nights)}. Total:{' '}
              <strong className="text-base">
                {formatMoney(total, HOTEL_PRICE_CURRENCY)}
              </strong>
            </p>
          </>
        )}
        <h4 className="mt-4 font-medium text-ink">Check-in and check-out</h4>
        <p className="mt-1">
          Check-in from {hotel.checkInTime}, check-out by {hotel.checkOutTime}.
        </p>
        <h4 className="mt-3 font-medium text-ink">Cancellation</h4>
        <div className="mt-1">
          <CancellationPolicy tiers={hotel.cancellationPolicy} />
        </div>
      </Panel>

      {shown && (
        <Notice tone="danger">
          {shown.message}{' '}
          {shown.action === 'login' && (
            <Link href={loginHref(returnTo)} className="underline">
              Log in
            </Link>
          )}
          {shown.action === 'search' && (
            <Link href="/hotels" className="underline">
              Search hotels
            </Link>
          )}
        </Notice>
      )}
      {errors.form && <Notice tone="danger">{errors.form}</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          busy={busy}
          disabled={Boolean(blocked) || authLoading || chosen.length === 0}
        >
          Hold these rooms for 10 minutes
        </Button>
        <Link href="/hotels" className={linkClassName}>
          Back to search
        </Link>
      </div>
      <p className="text-sm text-ink-muted">
        Nothing is charged yet. You accept the hotel&apos;s policies and pay on
        the next step.
      </p>
    </form>
  );
}
