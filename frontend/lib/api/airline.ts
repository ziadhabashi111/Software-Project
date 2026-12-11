import { api } from '@/lib/api';
import type {
  AirlineView,
  CabinInput,
  CancelFlightResult,
  CreateFlightInput,
  FlightView,
  UpdateCabinInput,
  UpdateFlightInput,
} from '@/lib/types/flights';

/** Airline moderator calls made from the browser (FLT-01, FLT-03 to FLT-06). */

const send = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

/** FLT-01: edit the airline's name or code. */
export function updateAirline(
  airlineId: string,
  input: { name?: string; code?: string },
): Promise<AirlineView> {
  return api<AirlineView>(`/airlines/${airlineId}`, send('PATCH', input));
}

/** FLT-03: create a Scheduled flight for my airline. */
export function createFlight(input: CreateFlightInput): Promise<FlightView> {
  return api<FlightView>('/flights', send('POST', input));
}

/** FLT-05: change the times (and the airports until the flight has a booking). */
export function updateFlight(
  flightId: string,
  input: UpdateFlightInput,
): Promise<FlightView> {
  return api<FlightView>(`/flights/${flightId}`, send('PATCH', input));
}

/** FLT-04: add a cabin class to a flight. */
export function addCabin(
  flightId: string,
  input: CabinInput,
): Promise<FlightView> {
  return api<FlightView>(`/flights/${flightId}/cabins`, send('POST', input));
}

/** FLT-04, FLT-05: change a cabin's price, seats or baggage. */
export function updateCabin(
  flightId: string,
  cabinId: string,
  input: UpdateCabinInput,
): Promise<FlightView> {
  return api<FlightView>(
    `/flights/${flightId}/cabins/${cabinId}`,
    send('PATCH', input),
  );
}

/** FLT-06: cancel the flight and refund every confirmed booking in full. Ask first. */
export function cancelFlight(flightId: string): Promise<CancelFlightResult> {
  return api<CancelFlightResult>(
    `/flights/${flightId}/cancel`,
    send('POST', { confirm: true }),
  );
}
