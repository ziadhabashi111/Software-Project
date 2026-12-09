import { api, apiBlob } from '@/lib/api';
import type {
  BookingQuote,
  BookingRequest,
  CancellationResult,
  FlightBooking,
} from '@/lib/types/flight-bookings';

/**
 * Flight booking calls made from the browser (mutations, polling, download).
 * Page loads are in `flight-bookings.server.ts`.
 */

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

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

/** FLT-23: re-read a booking while waiting for the backend to confirm it. */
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

/** PAY-02: record that I accepted the airline policies of this booking. */
export function acceptFlightBookingPolicies(
  id: string,
): Promise<{ bookingType: 'flight'; bookingId: string; acceptedAt: string }> {
  return api(`/bookings/flight/${id}/accept-policies`, { method: 'POST' });
}

/** FLT-23: the e-ticket PDF of a Confirmed or Completed booking. */
export function downloadFlightETicket(
  id: string,
): Promise<{ blob: Blob; filename: string }> {
  return apiBlob(`/flight-bookings/${id}/e-ticket`);
}

/**
 * Renews an expired access token: any call through `api()` refreshes once on
 * a 401, and sends a logged-out visitor to login.
 */
export function renewSession(): Promise<unknown> {
  return api('/auth/me');
}
