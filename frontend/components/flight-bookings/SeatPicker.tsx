'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { pickFlightSeat } from '@/lib/api/flight-bookings';
import { cn } from '@/lib/cn';
import type { SeatMap } from '@/lib/types/flight-bookings';
import { actionError, errorCode } from './api-error';
import { Notice } from './BookingParts';

/** A passenger who can have a seat (infants cannot), with their seat on this flight. */
export interface SeatedPassenger {
  /** Position in the booking, as the API counts it. */
  index: number;
  fullName: string;
  seat: string | null;
}

type SeatState = 'selected' | 'own' | 'taken' | 'free';

const SEAT_STYLES: Record<SeatState, string> = {
  selected: 'border-brand-700 bg-brand-600 text-white',
  own: 'border-brand-600 bg-brand-50 text-brand-700',
  taken: 'border-border bg-surface-muted text-ink-muted line-through',
  free: 'border-border bg-surface text-ink hover:bg-brand-50',
};

/**
 * FLT-28: pick a seat for each passenger on one flight of a Confirmed
 * booking. The seat map and the booking come from the server; picking a seat
 * sends it to the backend, which decides (a seat someone else took meanwhile
 * is refused with SEAT_TAKEN), then the page re-renders with fresh data.
 */
export function SeatPicker({
  bookingId,
  segmentIndex,
  passengers,
  seatMap,
}: {
  bookingId: string;
  segmentIndex: 0 | 1;
  passengers: SeatedPassenger[];
  seatMap: SeatMap;
}) {
  const router = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState(passengers[0]?.index ?? 0);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const passenger = passengers.find((p) => p.index === selected);
  /** Seat label -> the passenger of this booking sitting there. */
  const ownSeats = new Map(
    passengers.flatMap((p) => (p.seat ? [[p.seat, p] as const] : [])),
  );
  const aisleAfter = Math.ceil(seatMap.seatsPerRow / 2);

  function stateOf(label: string, taken: boolean): SeatState {
    const owner = ownSeats.get(label);
    if (owner) return owner.index === selected ? 'selected' : 'own';
    return taken ? 'taken' : 'free';
  }

  function labelOf(label: string, state: SeatState): string {
    const owner = ownSeats.get(label);
    if (owner) return `Seat ${label}, ${owner.fullName}'s seat`;
    return `Seat ${label}, ${state === 'taken' ? 'taken' : 'available'}`;
  }

  async function pick(seat: string) {
    if (!passenger) return;
    setPending(seat);
    setError(null);
    try {
      await pickFlightSeat(bookingId, {
        segmentIndex,
        passengerIndex: passenger.index,
        seat,
      });
      toast.show(
        `Seat ${seat} is now ${passenger.fullName}'s seat.`,
        'success',
      );
      router.refresh();
    } catch (caught) {
      setError(actionError(caught));
      const code = errorCode(caught);
      // Someone took the seat, or the booking or flight changed meanwhile:
      // re-read the map so the page shows what is true now.
      if (
        code === 'SEAT_TAKEN' ||
        code === 'NOT_CONFIRMED' ||
        code === 'SEAT_CHANGE_CLOSED'
      ) {
        router.refresh();
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <fieldset className="rounded-lg border border-border bg-surface p-4">
        <legend className="px-1 font-semibold text-ink">
          Who are you choosing for?
        </legend>
        <div className="mt-2 space-y-2">
          {passengers.map((p) => (
            <label
              key={p.index}
              htmlFor={`seat-passenger-${p.index}`}
              className="flex items-center gap-2 text-sm text-ink"
            >
              <input
                id={`seat-passenger-${p.index}`}
                type="radio"
                name="seat-passenger"
                checked={p.index === selected}
                disabled={pending !== null}
                onChange={() => {
                  setSelected(p.index);
                  setError(null);
                }}
              />
              <span>
                {p.fullName}:{' '}
                <span className="text-ink-muted">
                  {p.seat ? `seat ${p.seat}` : 'no seat chosen yet'}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && <Notice tone="danger">{error}</Notice>}
      {pending && (
        <p role="status" className="text-sm text-ink-muted">
          Saving seat {pending}…
        </p>
      )}

      <section
        aria-label={`${seatMap.cabinClass} seat map`}
        className="rounded-lg border border-border bg-surface p-4"
      >
        <p className="text-sm text-ink-muted">
          {seatMap.cabinClass}, {seatMap.totalSeats} seats. Front of the cabin
          at the top.
        </p>
        <div className="mt-3 overflow-x-auto">
          <div className="inline-flex flex-col gap-2">
            {seatMap.rows.map((row) => (
              <div key={row.row} className="flex items-center gap-1">
                <span className="w-6 shrink-0 text-right text-xs text-ink-muted">
                  {row.row}
                </span>
                {row.seats.map((seat, i) => {
                  const state = stateOf(seat.label, seat.taken);
                  return (
                    <span key={seat.label} className="flex items-center gap-1">
                      {i === aisleAfter && (
                        <span aria-hidden="true" className="w-2 shrink-0" />
                      )}
                      <button
                        type="button"
                        aria-label={labelOf(seat.label, state)}
                        aria-pressed={state === 'selected'}
                        disabled={
                          state !== 'free' || pending !== null || !passenger
                        }
                        onClick={() => pick(seat.label)}
                        className={cn(
                          'h-10 w-10 shrink-0 rounded-md border text-xs font-medium transition-colors disabled:cursor-not-allowed',
                          SEAT_STYLES[state],
                          pending === seat.label && 'animate-pulse',
                        )}
                      >
                        {seat.label.replace(/^\d+/, '')}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink">
          <Legend state="free" text="Available" />
          <Legend state="selected" text="This passenger's seat" />
          <Legend state="own" text="Another passenger on this booking" />
          <Legend state="taken" text="Taken" />
        </ul>
      </section>
    </div>
  );
}

function Legend({ state, text }: { state: SeatState; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn('h-4 w-4 rounded border', SEAT_STYLES[state])}
      />
      {text}
    </li>
  );
}
