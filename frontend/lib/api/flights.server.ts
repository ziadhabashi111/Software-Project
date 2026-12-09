import { serverApi } from '@/lib/api.server';
import { allPages } from '@/lib/api/all-pages';
import { buildSearchQuery } from '@/lib/api/flights';
import type { Paginated } from '@/lib/types/common';
import type {
  Airport,
  FlightDetails,
  FlightSearchParams,
  FlightSearchResult,
} from '@/lib/types/flights';

/** Flight reads made while rendering a page on the server. All of them are public. */

/** FLT-11, FLT-12, FLT-15: search flights. Prices and seats change, so never cached. */
export function searchFlights(
  params: FlightSearchParams,
): Promise<FlightSearchResult> {
  return serverApi<FlightSearchResult>(`/flights/search?${buildSearchQuery(params)}`);
}

/** FLT-17: one flight with its cabins and its airline's policies. */
export function getFlightDetails(id: string): Promise<FlightDetails> {
  return serverApi<FlightDetails>(`/flights/${id}`);
}

/** FLT-02: the airport list, for the search form. */
export function getAirports(): Promise<Airport[]> {
  return allPages((page) =>
    serverApi<Paginated<Airport>>(`/airports?page=${page}&limit=10`),
  );
}
