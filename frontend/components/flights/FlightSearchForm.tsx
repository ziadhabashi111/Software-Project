'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { buildSearchQuery } from '@/lib/api/flights';
import type { Airport } from '@/lib/types/flights';
import {
  FlightSearchFields,
  toCount,
  type SearchFilters,
} from './FlightSearchFields';

/**
 * The flight search form (FLT-11, FLT-12, FLT-15). It does not search itself:
 * it puts the filters in the URL, and the page (a server component) reads the
 * URL and fetches. That keeps refresh, back and shared links working.
 */
export function FlightSearchForm({
  initial,
  airports,
  errors,
}: {
  initial: SearchFilters;
  airports: Airport[];
  /** Field errors the API returned for the URL's search. */
  errors: Record<string, string>;
}) {
  const router = useRouter();
  const [filters, setFilters] = useState(initial);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const missing: Record<string, string> = {};
    if (!filters.from) missing.from = 'Choose the airport you fly from.';
    if (!filters.to) missing.to = 'Choose the airport you fly to.';
    if (filters.from && filters.from === filters.to) {
      missing.to = 'Choose two different airports.';
    }
    if (!filters.date) missing.date = 'Choose a departure date.';
    if (filters.roundTrip && !filters.returnDate) {
      missing.returnDate = 'Choose a return date, or pick one way.';
    }
    setProblems(missing);
    if (Object.keys(missing).length > 0) return;

    const query = buildSearchQuery({
      from: filters.from,
      to: filters.to,
      date: filters.date,
      ...(filters.roundTrip ? { returnDate: filters.returnDate } : {}),
      adults: toCount(filters.adults, 1),
      children: toCount(filters.children, 0),
      infants: toCount(filters.infants, 0),
      ...(filters.cabinClass ? { cabinClass: filters.cabinClass } : {}),
      ...(filters.minPrice ? { minPrice: filters.minPrice } : {}),
      ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
      sortBy: filters.sortBy,
      order: filters.order,
      page: 1,
    });
    startTransition(() => router.push(`/flights?${query}`));
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border-t-4 border-signal bg-surface p-5 shadow-lift sm:p-6"
      aria-label="Search flights"
    >
      <FlightSearchFields
        idPrefix="flights"
        filters={filters}
        airports={airports}
        errors={{ ...errors, ...problems }}
        onChange={(change) => setFilters((current) => ({ ...current, ...change }))}
      />
      <div className="flex justify-end">
        <Button type="submit" busy={pending}>
          Search flights
        </Button>
      </div>
    </form>
  );
}
