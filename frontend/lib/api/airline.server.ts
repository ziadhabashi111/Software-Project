import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  AirlineView,
  FlightBookingsView,
  FlightStatus,
  FlightView,
} from '@/lib/types/flights';

/** Airline moderator reads made while rendering a page on the server. */

export function getAirline(airlineId: string): Promise<AirlineView> {
  return serverApi<AirlineView>(`/airlines/${airlineId}`);
}

/** FLT-05: my airline's flights, newest departure first, 10 per page. */
export function listAirlineFlights(
  airlineId: string,
  options: { status?: FlightStatus; page: number },
): Promise<Paginated<FlightView>> {
  const query = new URLSearchParams({ page: String(options.page) });
  if (options.status) query.set('status', options.status);
  return serverApi<Paginated<FlightView>>(
    `/airlines/${airlineId}/flights?${query.toString()}`,
  );
}

/** FLT-29: the bookings of one of my flights, 10 per page, with seats remaining per cabin. */
export function getFlightBookings(
  flightId: string,
  page: number,
): Promise<FlightBookingsView> {
  return serverApi<FlightBookingsView>(
    `/flights/${flightId}/bookings?page=${page}`,
  );
}
