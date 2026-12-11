import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { PlaneIcon } from '@/components/ui/PlaneIcon';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney } from '@/lib/format';
import type { FlightCabin, FlightEnd, FlightView } from '@/lib/types/flights';
import { formatDuration } from './format';

function End({
  end,
  label,
  right = false,
}: {
  end: FlightEnd;
  label: string;
  right?: boolean;
}) {
  return (
    <div className={cn('min-w-0', right && 'text-right')}>
      <p className="sr-only">{label}</p>
      <p
        translate="no"
        className="font-display text-3xl font-bold text-ink sm:text-4xl"
      >
        {end.airport.iataCode}
      </p>
      {/* Each time is shown in ITS airport's own zone (GEN-06), with the offset. */}
      <p className="mt-1 font-display text-lg font-bold tabular-nums text-ink">
        {end.localTime}
      </p>
      <p className="text-sm text-ink">{formatDate(end.localDate)}</p>
      <p className="mt-1 text-sm text-ink-muted">{end.airport.name}</p>
      <p className="text-xs text-ink-muted">
        {end.airport.timeZone} (UTC{end.utcOffset})
      </p>
    </div>
  );
}

/**
 * One flight with its cabins (FLT-11, FLT-17), drawn as a ticket: the journey
 * above the tear line, the cabins and their prices below it. `action` renders
 * the button or link of each cabin: "Book" for a one-way trip, "Select" in a
 * round trip.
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
    <article className="drop-shadow-ticket transition-transform duration-200 hover:-translate-y-1">
      <div className="cut-b rounded-lg bg-surface px-5 pb-6 pt-4 sm:px-7">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h3 className="font-sans text-sm font-semibold text-ink">
            {flight.airline.name}{' '}
            <span translate="no" className="font-normal text-ink-muted">
              {flight.flightNumber}
            </span>
          </h3>
          <span className="flex items-center gap-3 text-sm">
            {flight.status !== 'Scheduled' && (
              <Badge
                tone={flight.status === 'Cancelled' ? 'danger' : 'neutral'}
              >
                {flight.status}
              </Badge>
            )}
            {!hideDetailsLink && (
              <Link
                href={`/flights/${flight.id}`}
                className="text-brand-700 hover:underline"
              >
                Details
                <span className="sr-only">
                  {' '}
                  of flight {flight.flightNumber}
                </span>
              </Link>
            )}
          </span>
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 sm:gap-6">
          <End end={flight.departure} label="Departs" />
          <div className="flex w-16 flex-col items-center pt-1 text-xs text-ink-muted sm:w-40">
            <span className="flex w-full items-center gap-1 text-brand-600">
              <span className="flex-1 border-t-2 border-dashed border-brand-300" />
              <PlaneIcon className="size-5 rotate-90" />
              <span className="flex-1 border-t-2 border-dashed border-brand-300" />
            </span>
            <span className="mt-1 whitespace-nowrap">
              <span className="sr-only">Flight time </span>
              {formatDuration(flight.durationMinutes)}
            </span>
          </div>
          <End end={flight.arrival} label="Arrives" right />
        </div>
      </div>
      <div className="cut-t relative rounded-lg bg-surface px-2 py-2 sm:px-4">
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 border-t-2 border-dashed border-border"
        />
        <ul className="divide-y divide-border">
          {flight.cabins.map((cabin) => (
            <li
              key={cabin.id}
              className={cn(
                'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-3',
                cabin.id === highlightCabin && 'rounded-md bg-brand-50',
              )}
            >
              <div className="min-w-0">
                <p className="font-semibold text-ink">{cabin.cabinClass}</p>
                <p className="text-sm text-ink-muted">
                  <span
                    className={cn(
                      cabin.seatsRemaining < 10 && 'font-semibold text-warning',
                    )}
                  >
                    {cabin.seatsRemaining}{' '}
                    {cabin.seatsRemaining === 1 ? 'seat' : 'seats'} left
                  </span>
                  , {cabin.freeBags} free{' '}
                  {cabin.freeBags === 1 ? 'bag' : 'bags'} up to{' '}
                  {cabin.maxBagWeightKg}&nbsp;kg
                </p>
              </div>
              <div className="ml-auto flex items-center gap-4">
                <p className="font-display text-xl font-bold tabular-nums text-ink">
                  {formatMoney(cabin.price)}
                </p>
                {action?.(cabin)}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
