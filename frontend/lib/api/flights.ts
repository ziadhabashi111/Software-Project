import { api } from '@/lib/api';
import { allPages } from '@/lib/api/all-pages';
import type { Paginated } from '@/lib/types/common';
import type {
  Airport,
  FlightSearchParams,
  ItineraryFlightSearchResult,
} from '@/lib/types/flights';

/** Flight calls made from the browser. Page loads are in `flights.server.ts`. */

/**
 * The query string for a flight search (FLT-11, FLT-12, FLT-15). The same
 * builder serves the public search page and the itinerary search, so the URL a
 * user sees is exactly what the API receives. Empty filters are left out.
 */
export function buildSearchQuery(params: FlightSearchParams): string {
  const query = new URLSearchParams();
  query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  if (params.date) query.set('date', params.date);
  if (params.returnDate) query.set('returnDate', params.returnDate);
  query.set('adults', String(params.adults));
  query.set('children', String(params.children));
  query.set('infants', String(params.infants));
  if (params.cabinClass) query.set('cabinClass', params.cabinClass);
  if (params.minPrice) query.set('minPrice', params.minPrice);
  if (params.maxPrice) query.set('maxPrice', params.maxPrice);
  query.set('sortBy', params.sortBy);
  query.set('order', params.order);
  query.set('page', String(params.page));
  return query.toString();
}

/** The read-only airport list (FLT-02), for the origin and destination selectors. */
export function listAirports(): Promise<Airport[]> {
  return allPages((page) =>
    api<Paginated<Airport>>(`/airports?page=${page}&limit=10`),
  );
}

/** ITN-26: flights to the city of the itinerary's first day. */
export function searchItineraryFlights(
  itineraryId: string,
  params: FlightSearchParams & { roundTrip: boolean },
): Promise<ItineraryFlightSearchResult> {
  const query = new URLSearchParams(buildSearchQuery(params));
  if (params.roundTrip) query.set('roundTrip', 'true');
  return api<ItineraryFlightSearchResult>(
    `/itineraries/${itineraryId}/flights?${query.toString()}`,
  );
}
