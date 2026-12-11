import { ApiRequestError } from '@/lib/api';
import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  BookableFlight,
  BookedSegment,
  BookingGroup,
  CabinClass,
  FlightBooking,
  FlightPoliciesView,
  SeatMap,
} from '@/lib/types/flight-bookings';
import type { FlightSearchItem, FlightSearchResult } from '@/lib/types/flights';

/** Flight booking reads made while rendering a page on the server. */

/** FLT-17 (public): the flight, its cabins and the airline's policies. */
export function getBookableFlight(flightId: string): Promise<BookableFlight> {
  return serverApi<BookableFlight>(`/flights/${flightId}`);
}

/** FLT-25: one group of my bookings, 10 per page. */
export function listMyFlightBookings(
  group: BookingGroup,
  page = 1,
): Promise<Paginated<FlightBooking>> {
  const query = new URLSearchParams({ group, page: String(page) });
  return serverApi<Paginated<FlightBooking>>(`/flight-bookings?${query}`);
}

export function getMyFlightBooking(id: string): Promise<FlightBooking> {
  return serverApi<FlightBooking>(`/flight-bookings/${id}`);
}

/** PAY-02: the airline policies of a booking and whether I accepted them. */
export function getFlightBookingPolicies(
  id: string,
): Promise<FlightPoliciesView> {
  return serverApi<FlightPoliciesView>(`/bookings/flight/${id}/policies`);
}

/** FLT-28 (public): the seat map of one cabin of a flight. */
export function getSeatMap(
  flightId: string,
  cabinClass: CabinClass,
): Promise<SeatMap> {
  const query = new URLSearchParams({ cabinClass });
  return serverApi<SeatMap>(`/flights/${flightId}/seats?${query}`);
}

/** How many search pages (10 flights each) the change page reads at most. */
const CHANGE_SEARCH_PAGES = 5;

export interface ChangeOptions {
  /** Flights of the same airline, route and cabin on that date, without the current one. */
  flights: FlightSearchItem[];
  /** True when more results existed than the pages read. */
  truncated: boolean;
}

/**
 * FLT-27: the flights a booked segment can move to on `date` (the local date
 * at the departure airport). The public search (FLT-11) has no airline
 * filter, so this reads a few pages and keeps the same airline. The search
 * already keeps only Scheduled flights with seats for the booking's
 * passengers in that cabin; the backend checks everything again on change.
 */
export async function findChangeOptions(
  booking: FlightBooking,
  segment: BookedSegment,
  date: string,
): Promise<ChangeOptions> {
  const count = (type: string) =>
    String(booking.passengers.filter((p) => p.type === type).length);
  const query = new URLSearchParams({
    from: segment.departure.airport.iataCode,
    to: segment.arrival.airport.iataCode,
    date,
    cabinClass: segment.cabinClass,
    adults: count('adult'),
    children: count('child'),
    infants: count('infant'),
    sortBy: 'departure',
    order: 'asc',
  });

  const flights: FlightSearchItem[] = [];
  let read = 0;
  let total = 0;
  for (let page = 1; page <= CHANGE_SEARCH_PAGES; page += 1) {
    query.set('page', String(page));
    const result = await serverApi<FlightSearchResult>(
      `/flights/search?${query}`,
    );
    const { items } = result.outbound;
    total = result.outbound.total;
    read += items.length;
    flights.push(
      ...items.filter(
        (flight) =>
          flight.airline.id === segment.airline.id &&
          flight.id !== segment.flightId,
      ),
    );
    if (items.length === 0 || read >= total) break;
  }
  return { flights, truncated: read < total };
}

/**
 * Why a page could not load its data:
 * - `session`: the access token expired (401). Refresh in the browser, then re-render.
 * - `forbidden`: this role may not see it (403).
 * - `missing`: no such booking, or it belongs to someone else (404, or a malformed id).
 */
export type LoadFailure = 'session' | 'forbidden' | 'missing';

export type Loaded<T> =
  { ok: true; data: T } | { ok: false; reason: LoadFailure };

/** Runs a server read and turns the expected failures into a state the page renders. */
export async function loadForPage<T>(
  read: () => Promise<T>,
): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await read() };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      if (error.status === 401) return { ok: false, reason: 'session' };
      if (error.status === 403) return { ok: false, reason: 'forbidden' };
      if (error.status === 404 || error.status === 400) {
        return { ok: false, reason: 'missing' };
      }
    }
    throw error;
  }
}
