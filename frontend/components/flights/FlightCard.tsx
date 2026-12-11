import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { formatAirportTime, formatMoney } from '@/lib/format';
import type { FlightCabin, FlightEnd, FlightView } from '@/lib/types/flights';
import { formatDuration } from './format';

function End({ end, label }: { end: FlightEnd; label: string }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="font-medium text-ink">
        {end.airport.iataCode}
        <span className="ml-2 text-sm font-normal text-ink-muted">
          {end.airport.name}
        </span>
      </p>
      {/* Each time is shown in ITS airport's own zone (GEN-06), with the offset. */}
      <p className="text-sm text-ink">
        {formatAirportTime(end.utc, end.airport.timeZone)}
      </p>
      <p className="text-xs text-ink-muted">
        {end.airport.timeZone} (UTC{end.utcOffset})
      </p>
    </div>
  );
}

/**
 * One flight with its cabins (FLT-11, FLT-17). `action` renders the button or
 * link of each cabin: "Book" for a one-way trip, "Select" in a round trip.
 */
export function FlightCard({
  flight,
  action,
  highlightCabin,
  hideDetailsLink = false,
}: {
  flight: FlightView;
  action?: (cabin: FlightCabin) => ReactNode;
  highlightCabin?: string;
  /** On the flight's own page the link would point to itself. */
  hideDetailsLink?: boolean;
}) {
  return (
    <article className="rounded-lg border border-border bg-surface p-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium text-ink">
          {flight.airline.name}{' '}
          <span className="text-ink-muted">· {flight.flightNumber}</span>
        </h3>
        <span className="flex items-center gap-2 text-sm text-ink-muted">
          {formatDuration(flight.durationMinutes)}
          {flight.status !== 'Scheduled' && (
            <Badge tone={flight.status === 'Cancelled' ? 'danger' : 'neutral'}>
              {flight.status}
            </Badge>
          )}
          {!hideDetailsLink && (
            <Link
              href={`/flights/${flight.id}`}
              className="text-brand-700 hover:underline"
            >
              Details
            </Link>
          )}
        </span>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <End end={flight.departure} label="Departs" />
        <End end={flight.arrival} label="Arrives" />
      </div>
      <ul className="mt-4 divide-y divide-border border-t border-border">
        {flight.cabins.map((cabin) => (
          <li
            key={cabin.id}
            className={
              cabin.id === highlightCabin
                ? 'flex flex-wrap items-center justify-between gap-2 bg-brand-50 py-2'
                : 'flex flex-wrap items-center justify-between gap-2 py-2'
            }
          >
            <span>
              <span className="font-medium text-ink">{cabin.cabinClass}</span>
              <span className="ml-2 text-sm text-ink-muted">
                {cabin.seatsRemaining} {cabin.seatsRemaining === 1 ? 'seat' : 'seats'} left ·{' '}
                {cabin.freeBags} free{' '}
                {cabin.freeBags === 1 ? 'bag' : 'bags'} up to{' '}
                {cabin.maxBagWeightKg} kg
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span className="font-semibold text-ink">
                {formatMoney(cabin.price)}
              </span>
              {action?.(cabin)}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
