import { ApiRequestError } from '@/lib/api';
import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  BookableFlight,
  BookingGroup,
  FlightBooking,
  FlightPoliciesView,
} from '@/lib/types/flight-bookings';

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
