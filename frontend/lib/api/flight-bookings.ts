import { api, API_URL, ApiRequestError, type ApiError } from '@/lib/api';
import type {
  BookableFlight,
  BookingGroup,
  BookingQuote,
  BookingRequest,
  CancellationResult,
  FlightBooking,
  FlightPoliciesView,
  Paginated,
} from '@/lib/types/flight-bookings';

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

/** FLT-17 (public): the flight, its cabins and the airline's policies. */
export function getBookableFlight(flightId: string): Promise<BookableFlight> {
  return api<BookableFlight>(`/flights/${flightId}`, { cache: 'no-store' });
}

/** FLT-19, FLT-21: price and validate the booking. Nothing is stored or held. */
export function quoteFlightBooking(
  request: BookingRequest,
): Promise<BookingQuote> {
  return api<BookingQuote>('/flight-bookings', json(request));
}

/** FLT-22: hold the seats for 10 minutes and create the Pending Payment booking. */
export function holdFlightBooking(
  request: BookingRequest,
): Promise<FlightBooking> {
  return api<FlightBooking>('/flight-bookings/hold', json(request));
}

/** FLT-25: one group of my bookings, 10 per page. */
export function listMyFlightBookings(
  group: BookingGroup,
  page = 1,
): Promise<Paginated<FlightBooking>> {
  const query = new URLSearchParams({ group, page: String(page) });
  return api<Paginated<FlightBooking>>(`/flight-bookings?${query}`);
}

export function getFlightBooking(id: string): Promise<FlightBooking> {
  return api<FlightBooking>(`/flight-bookings/${id}`);
}

/** FLT-26: the refund the user would get now. Changes nothing. */
export function previewFlightCancellation(
  id: string,
): Promise<CancellationResult> {
  return api<CancellationResult>(`/flight-bookings/${id}/cancel`, json({}));
}

/** FLT-26: cancel after the user confirmed. */
export function cancelFlightBooking(id: string): Promise<CancellationResult> {
  return api<CancellationResult>(
    `/flight-bookings/${id}/cancel`,
    json({ confirm: true }),
  );
}

/** PAY-02: the airline policies of a booking and whether I accepted them. */
export function getFlightBookingPolicies(
  id: string,
): Promise<FlightPoliciesView> {
  return api<FlightPoliciesView>(`/bookings/flight/${id}/policies`);
}

export function acceptFlightBookingPolicies(
  id: string,
): Promise<{ bookingType: 'flight'; bookingId: string; acceptedAt: string }> {
  return api(`/bookings/flight/${id}/accept-policies`, { method: 'POST' });
}

/**
 * FLT-23: the e-ticket PDF of a Confirmed or Completed booking.
 * Fetched here because `api()` only returns JSON; move to the shell's file
 * download helper when it lands.
 */
export async function downloadFlightETicket(
  id: string,
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(`${API_URL}/flight-bookings/${id}/e-ticket`, {
    credentials: 'include',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(res.status, body);
  }
  const named = /filename="([^"]+)"/.exec(
    res.headers.get('Content-Disposition') ?? '',
  );
  return { blob: await res.blob(), filename: named?.[1] ?? 'e-ticket.pdf' };
}
