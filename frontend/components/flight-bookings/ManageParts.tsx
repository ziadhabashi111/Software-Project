import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName, FormField } from '@/components/ui/FormField';
import { cn } from '@/lib/cn';
import type { BookedSegment, FlightBooking } from '@/lib/types/flight-bookings';
import { linkClassName } from './BookingParts';
import { airportTime } from './format';

/** Shared pieces of the pages that manage a Confirmed booking (FLT-27, FLT-28). */

export type SegmentIndex = 0 | 1;

/** `?segment=` as a flight of this booking: 1 only for the return of a round trip. */
export function segmentIndexFrom(
  param: string | string[] | undefined,
  segmentCount: number,
): SegmentIndex {
  return param === '1' && segmentCount > 1 ? 1 : 0;
}

export function segmentTitle(index: number): string {
  return index === 0 ? 'Outbound' : 'Return';
}

/** One line naming a booked flight: number, route and local departure time. */
export function segmentSummary(segment: BookedSegment): string {
  return `${segment.airline.name} ${segment.flightNumber}, ${segment.departure.airport.iataCode} to ${segment.arrival.airport.iataCode}, departs ${airportTime(segment.departure)}`;
}

/** Outbound / Return links for a round trip; nothing for a one-way booking. */
export function SegmentSwitch({
  booking,
  current,
  path,
}: {
  booking: FlightBooking;
  current: SegmentIndex;
  path: string;
}) {
  if (booking.segments.length < 2) return null;
  return (
    <nav aria-label="Flights of this booking" className="flex gap-2">
      {booking.segments.map((segment, i) => (
        <Link
          key={segment.flightId}
          href={`${path}?segment=${i}`}
          aria-current={i === current ? 'page' : undefined}
          className={cn(
            'rounded-md border px-3 py-2 text-sm font-medium',
            i === current
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-border bg-surface text-ink hover:bg-surface-muted',
          )}
        >
          {segmentTitle(i)}
        </Link>
      ))}
    </nav>
  );
}

export function BackToBooking({ bookingId }: { bookingId: string }) {
  return (
    <p>
      <Link href={`/flights/bookings/${bookingId}`} className={linkClassName}>
        Back to the booking
      </Link>
    </p>
  );
}

/**
 * FLT-27: the date to look for other flights on. A plain GET form, so the
 * date lives in the URL (refresh and shared links work) and needs no script.
 */
export function ChangeDateForm({
  path,
  segment,
  date,
}: {
  path: string;
  segment: SegmentIndex;
  date: string;
}) {
  return (
    <form
      method="get"
      action={path}
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="segment" value={segment} />
      <div className="sm:w-64">
        <FormField
          label="Departure date (local time at the airport)"
          htmlFor="change-date"
        >
          <input
            id="change-date"
            name="date"
            type="date"
            required
            defaultValue={date}
            className={fieldInputClassName}
          />
        </FormField>
      </div>
      <div className="sm:mb-4">
        <Button type="submit">Find flights</Button>
      </div>
    </form>
  );
}
