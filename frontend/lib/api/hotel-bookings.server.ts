import { ApiRequestError } from '@/lib/api';
import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  AvailableRooms,
  HotelPoliciesView,
  HotelProfile,
  HotelReservation,
  HotelReview,
  HotelReviewsPage,
  ReservationGroup,
} from '@/lib/types/hotel-bookings';

/** Hotel booking reads made while rendering a page on the server. */

/** HTL-08 (public): the hotel, its check-in times and cancellation policy. */
export function getHotelProfile(hotelId: string): Promise<HotelProfile> {
  return serverApi<HotelProfile>(`/hotels/${hotelId}`);
}

/** HTL-15 (public): the rooms free for every night of the stay, priced. */
export function getAvailableRooms(
  hotelId: string,
  checkIn: string,
  checkOut: string,
): Promise<AvailableRooms> {
  const query = new URLSearchParams({ checkIn, checkOut });
  return serverApi<AvailableRooms>(
    `/hotels/${hotelId}/rooms/available?${query}`,
  );
}

/** HTL-20: one group of my reservations, 10 per page. */
export function listMyHotelReservations(
  group: ReservationGroup,
  page = 1,
): Promise<Paginated<HotelReservation>> {
  const query = new URLSearchParams({ group, page: String(page) });
  return serverApi<Paginated<HotelReservation>>(`/hotel-bookings?${query}`);
}

export function getMyHotelReservation(id: string): Promise<HotelReservation> {
  return serverApi<HotelReservation>(`/hotel-bookings/${id}`);
}

/** PAY-02: the hotel policies of a reservation and whether I accepted them. */
export function getHotelBookingPolicies(
  id: string,
): Promise<HotelPoliciesView> {
  return serverApi<HotelPoliciesView>(`/bookings/hotel/${id}/policies`);
}

/** HTL-24 (public): one page of a hotel's reviews, newest first. */
export function getHotelReviews(
  hotelId: string,
  page = 1,
): Promise<HotelReviewsPage> {
  return serverApi<HotelReviewsPage>(`/hotels/${hotelId}/reviews?page=${page}`);
}

/** Pages read at most when looking for my review of one stay. */
const MY_REVIEW_PAGES = 5;

/**
 * HTL-23: my review of this reservation, or null. The API has no "my review"
 * read, so this walks the hotel's reviews (newest first, where a recent stay's
 * review is) and stops at the first match.
 */
export async function findMyReview(
  hotelId: string,
  reservationId: string,
): Promise<HotelReview | null> {
  for (let page = 1; page <= MY_REVIEW_PAGES; page += 1) {
    const result = await getHotelReviews(hotelId, page);
    const mine = result.items.find((r) => r.reservationId === reservationId);
    if (mine) return mine;
    if (page * result.limit >= result.total) break;
  }
  return null;
}

/**
 * Why a page could not load its data:
 * - `session`: the access token expired (401). Refresh in the browser, then re-render.
 * - `forbidden`: this role may not see it (403).
 * - `missing`: no such reservation, or it belongs to someone else (404, or a malformed id).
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
