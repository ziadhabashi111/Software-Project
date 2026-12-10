'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  EMPTY_FILTERS,
  FlightSearchFields,
  toCount,
  type SearchFilters,
} from '@/components/flights/FlightSearchFields';
import { FlightResults } from '@/components/flights/FlightResults';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { listAirports, searchItineraryFlights } from '@/lib/api/flights';
import { formatDate } from '@/lib/format';
import type {
  Airport,
  FlightSearchParams,
  ItineraryFlightSearchResult,
} from '@/lib/types/flights';
import { errorMessage, fieldMessages } from './field-errors';

type Outcome =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: ItineraryFlightSearchResult };

/**
 * Search flights from this itinerary (ITN-26, FLT-11, FLT-12). The user picks
 * the origin airport; the destination is any airport in the city of the
 * itinerary's first day, the outbound date defaults to the start date and the
 * return date to the last day's date. Habashi mounts it in the itinerary editor.
 * Client component: it is a form whose results change with every search.
 */
export function ItineraryFlightSearch({
  itineraryId,
}: {
  itineraryId: string;
}) {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [outcome, setOutcome] = useState<Outcome>({ status: 'idle' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [airportsFailed, setAirportsFailed] = useState(false);

  useEffect(() => {
    listAirports().then(setAirports, () => setAirportsFailed(true));
  }, []);

  async function run(nextPage: number) {
    if (!filters.from) {
      setErrors({ from: 'Choose the airport you fly from.' });
      return;
    }
    setErrors({});
    setOutcome({ status: 'loading' });
    const params: FlightSearchParams & { roundTrip: boolean } = {
      from: filters.from,
      ...(filters.date ? { date: filters.date } : {}),
      ...(filters.roundTrip && filters.returnDate
        ? { returnDate: filters.returnDate }
        : {}),
      adults: toCount(filters.adults, 1),
      children: toCount(filters.children, 0),
      infants: toCount(filters.infants, 0),
      ...(filters.cabinClass ? { cabinClass: filters.cabinClass } : {}),
      ...(filters.minPrice ? { minPrice: filters.minPrice } : {}),
      ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
      sortBy: filters.sortBy,
      order: filters.order,
      page: nextPage,
      roundTrip: filters.roundTrip,
    };
    try {
      const result = await searchItineraryFlights(itineraryId, params);
      setPage(nextPage);
      setOutcome({ status: 'ready', result });
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      setOutcome(
        Object.keys(fields).length > 0
          ? { status: 'idle' }
          : { status: 'error', message: errorMessage(error) },
      );
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(1);
  }

  const passengers = {
    adults: toCount(filters.adults, 1),
    children: toCount(filters.children, 0),
    infants: toCount(filters.infants, 0),
  };
  const busy = outcome.status === 'loading';
  const result = outcome.status === 'ready' ? outcome.result : null;
  const lastPage = result
    ? Math.max(
        1,
        Math.ceil(
          Math.max(result.outbound.total, result.return?.total ?? 0) /
            result.outbound.limit,
        ),
      )
    : 1;

  return (
    <section aria-labelledby="flight-search-heading" className="space-y-4">
      <h2 id="flight-search-heading" className="text-xl font-semibold text-ink">
        Find flights to this trip
      </h2>
      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-lg border border-border bg-surface p-4"
      >
        {airportsFailed && (
          <p role="alert" className="mb-3 text-sm text-danger">
            The airport list could not be loaded. Reload the page to try again.
          </p>
        )}
        {errors.itinerary && (
          <p role="alert" className="mb-3 text-sm text-danger">
            {errors.itinerary}
          </p>
        )}
        <FlightSearchFields
          idPrefix="itin-flights"
          filters={filters}
          airports={airports}
          errors={errors}
          itinerary
          onChange={(change) => setFilters((current) => ({ ...current, ...change }))}
        />
        <div className="flex justify-end">
          <Button type="submit" busy={busy}>
            Search flights
          </Button>
        </div>
      </form>

      {outcome.status === 'loading' && <Loading label="Searching flights…" />}
      {outcome.status === 'error' && (
        <ErrorState
          title="The search failed"
          message={outcome.message}
          onRetry={() => void run(page)}
        />
      )}
      {result && (
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            From {result.searched.originAirport} to{' '}
            {result.searched.destinationAirports.join(', ') || 'no airport'} (
            {result.searched.destinationCity}) on{' '}
            {formatDate(result.searched.date)}
            {result.searched.returnDate &&
              `, back on ${formatDate(result.searched.returnDate)}`}
            .
          </p>
          <FlightResults result={result} passengers={passengers} />
          {lastPage > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between text-sm"
            >
              <Button
                variant="secondary"
                disabled={page <= 1 || busy}
                onClick={() => void run(page - 1)}
              >
                Previous
              </Button>
              <span className="text-ink-muted">
                Page {page} of {lastPage}
              </span>
              <Button
                variant="secondary"
                disabled={page >= lastPage || busy}
                onClick={() => void run(page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
