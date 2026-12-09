import { api } from '@/lib/api';
import type {
  CancellationPreview,
  CancellationResult,
  HotelBookingRequest,
  HotelReservation,
  HotelReview,
  ReviewInput,
} from '@/lib/types/hotel-bookings';

/**
 * Hotel booking calls made from the browser (mutations and polling).
 * Page loads are in `hotel-bookings.server.ts`.
 */

const post = (body?: unknown): RequestInit => ({
  method: 'POST',
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

/** HTL-16, HTL-18: hold the rooms for 10 minutes (all or nothing). */
export function holdHotelRooms(
  request: HotelBookingRequest,
): Promise<HotelReservation> {
  return api<HotelReservation>('/hotel-bookings', post(request));
}

/** HTL-17: re-read a reservation while waiting for the backend to confirm it. */
export function getHotelReservation(id: string): Promise<HotelReservation> {
  return api<HotelReservation>(`/hotel-bookings/${id}`);
}

/** PAY-02: record that I accepted the hotel policies of this reservation. */
export function acceptHotelPolicies(
  id: string,
): Promise<{ bookingType: 'hotel'; bookingId: string; acceptedAt: string }> {
  return api(`/bookings/hotel/${id}/accept-policies`, post());
}

/** HTL-21: the refund I would get if I cancelled now. Changes nothing. */
export function previewHotelCancellation(
  id: string,
): Promise<CancellationPreview> {
  return api<CancellationPreview>(`/hotel-bookings/${id}/cancellation`);
}

/** HTL-21: cancel after the user confirmed. */
export function cancelHotelReservation(
  id: string,
): Promise<CancellationResult> {
  return api<CancellationResult>(
    `/hotel-bookings/${id}/cancel?confirm=true`,
    post(),
  );
}

/** HTL-23: review a completed stay. */
export function createHotelReview(
  reservationId: string,
  input: ReviewInput,
): Promise<HotelReview> {
  return api<HotelReview>(
    `/hotel-bookings/${reservationId}/review`,
    post(input),
  );
}

/** HTL-23: change my review. `text: null` removes the text. */
export function updateHotelReview(
  id: string,
  input: Partial<ReviewInput>,
): Promise<HotelReview> {
  return api<HotelReview>(`/reviews/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

/** HTL-23: delete my review. */
export function deleteHotelReview(id: string): Promise<void> {
  return api<void>(`/reviews/${id}`, { method: 'DELETE' });
}

/**
 * Renews an expired access token: any call through `api()` refreshes once on
 * a 401, and sends a logged-out visitor to login.
 */
export function renewSession(): Promise<unknown> {
  return api('/auth/me');
}
