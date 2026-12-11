'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import type { FlightSearchItem, FlightSearchResult } from '@/lib/types/flights';
import { FlightCard } from './FlightCard';
import { bookingHref, type Passengers, type Pick } from './format';

const linkButton =
  'inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700';

function Leg({
  title,
  items,
  picked,
  onPick,
  passengers,
  bookable,
}: {
  title: string;
  items: FlightSearchItem[];
  picked: Pick | null;
  onPick: (pick: Pick) => void;
  passengers: Passengers;
  /** One-way results book straight away; round-trip results select first. */
  bookable: boolean;
}) {
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      {items.map((flight) => (
        <FlightCard
          key={flight.id}
          flight={flight}
          highlightCabin={
            picked?.flightId === flight.id
              ? flight.cabins.find((c) => c.cabinClass === picked.cabin)?.id
              : undefined
          }
          action={(cabin) =>
            bookable ? (
              <Link
                href={bookingHref(
                  { flightId: flight.id, cabin: cabin.cabinClass },
                  null,
                  passengers,
                )}
                className={linkButton}
              >
                Book
              </Link>
            ) : (
              <Button
                variant={
                  picked?.flightId === flight.id &&
                  picked.cabin === cabin.cabinClass
                    ? 'primary'
                    : 'secondary'
                }
                aria-pressed={
                  picked?.flightId === flight.id &&
                  picked.cabin === cabin.cabinClass
                }
                onClick={() =>
                  onPick({ flightId: flight.id, cabin: cabin.cabinClass })
                }
              >
                {picked?.flightId === flight.id &&
                picked.cabin === cabin.cabinClass
                  ? 'Selected'
                  : 'Select'}
              </Button>
            )
          }
        />
      ))}
    </section>
  );
}

/**
 * Search results (FLT-11, FLT-12). A one-way trip has a "Book" link on every
 * cabin. A round trip shows the outbound and return options; the user selects
 * one cabin in each, then continues to the booking page, which books both as one
 * booking with one payment. The passenger counts are passed on in the link.
 * Pagination is the caller's job (the page puts `page` in the URL).
 */
export function FlightResults({
  result,
  passengers,
}: {
  result: FlightSearchResult;
  passengers: Passengers;
}) {
  const [outbound, setOutbound] = useState<Pick | null>(null);
  const [returning, setReturning] = useState<Pick | null>(null);
  const roundTrip = result.return !== null;

  // A new search starts with nothing selected.
  useEffect(() => {
    setOutbound(null);
    setReturning(null);
  }, [result]);

  const nothing =
    result.outbound.items.length === 0 &&
    (!result.return || result.return.items.length === 0);
  if (nothing) {
    return (
      <EmptyState
        title={result.message ?? 'No flights found'}
        message="Try other dates, fewer passengers or a wider price range."
      />
    );
  }

  return (
    <div className="space-y-6">
      {result.message && (
        <p role="status" className="rounded-md bg-warning-bg px-3 py-2 text-sm text-warning">
          {result.message}
        </p>
      )}
      <Leg
        title={roundTrip ? 'Outbound flights' : 'Flights'}
        items={result.outbound.items}
        picked={outbound}
        onPick={setOutbound}
        passengers={passengers}
        bookable={!roundTrip}
      />
      {result.return && (
        <Leg
          title="Return flights"
          items={result.return.items}
          picked={returning}
          onPick={setReturning}
          passengers={passengers}
          bookable={false}
        />
      )}
      {roundTrip && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
          <p className="text-sm text-ink-muted">
            {outbound && returning
              ? 'Both flights are selected.'
              : 'Select one cabin on an outbound flight and one on a return flight.'}
          </p>
          {outbound && returning ? (
            <Link
              href={bookingHref(outbound, returning, passengers)}
              className={linkButton}
            >
              Continue to booking
            </Link>
          ) : (
            <Button disabled>Continue to booking</Button>
          )}
        </div>
      )}
    </div>
  );
}
