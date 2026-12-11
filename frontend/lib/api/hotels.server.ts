import { cache } from 'react';
import { serverApi } from '@/lib/api.server';
import { allPages } from '@/lib/api/all-pages';
import { requireRole } from '@/lib/auth.server';
import type { Paginated } from '@/lib/types/common';
import type {
  City,
  Country,
  HotelDetails,
  HotelSummary,
  ModeratorHotel,
  ModeratorReservation,
  ModeratorRoom,
  RoomStatusView,
} from '@/lib/types/hotels';

/** Hotel reads made while rendering a page on the server. */

/** HTL-11, HTL-12 (public): one page of hotels free for the stay. */
export function searchHotels(
  query: URLSearchParams,
): Promise<Paginated<HotelSummary>> {
  return serverApi<Paginated<HotelSummary>>(`/hotels/search?${query}`);
}

/** HTL-02 (public). Cached per request: the metadata and the page both read it. */
export const getHotelDetails = cache(
  (id: string): Promise<HotelDetails> =>
    serverApi<HotelDetails>(`/hotels/${encodeURIComponent(id)}`),
);

/** The official city and country lists (GEN-12), for the destination selectors. */
export function listCities(): Promise<City[]> {
  return allPages((page) =>
    serverApi<Paginated<City>>(`/cities?page=${page}&limit=10`),
  );
}

export function listCountries(): Promise<Country[]> {
  return allPages((page) =>
    serverApi<Paginated<Country>>(`/countries?page=${page}&limit=10`),
  );
}

/** HTL-22: reservations of the moderator's own hotel, latest check-in first. */
export function listHotelReservations(
  hotelId: string,
  page: number,
): Promise<Paginated<ModeratorReservation>> {
  return serverApi<Paginated<ModeratorReservation>>(
    `/hotels/${hotelId}/reservations?page=${page}&limit=10`,
  );
}


/** Hotel moderator reads made while rendering a page on the server. */

/**
 * Who is looking at a hotel moderator page. A guest goes to login and back; a
 * wrong role goes to its own home (both inside `requireRole`). A moderator
 * whose account is not linked to a hotel gets `no-hotel`. The backend still
 * checks every request against the moderator's own hotel.
 */
export type ModeratorViewer =
  | { status: 'expired' }
  | { status: 'no-hotel' }
  | { status: 'ok'; hotelId: string };

export async function requireHotelModerator(
  returnTo: string,
): Promise<ModeratorViewer> {
  const viewer = await requireRole(['hotel_moderator'], returnTo);
  if (viewer.status === 'expired') return viewer;
  const hotelId = viewer.user.providerId;
  return hotelId ? { status: 'ok', hotelId } : { status: 'no-hotel' };
}

/** HTL-01, 09, 10: the hotel as its moderator sees it (also when deactivated). */
export function getMyHotel(hotelId: string): Promise<ModeratorHotel> {
  return serverApi<ModeratorHotel>(`/hotels/${hotelId}`);
}

/** HTL-03, 04, 06: one page of rooms (10), with their ranges. */
export function listMyRooms(
  hotelId: string,
  page = 1,
): Promise<Paginated<ModeratorRoom>> {
  return serverApi<Paginated<ModeratorRoom>>(
    `/hotels/${hotelId}/rooms?page=${page}`,
  );
}

/** HTL-08: one page of rooms, night by night, `from` to `to` (both included). */
export function getRoomStatus(
  hotelId: string,
  from: string,
  to: string,
  page = 1,
): Promise<RoomStatusView> {
  const query = new URLSearchParams({ from, to, page: String(page) });
  return serverApi<RoomStatusView>(`/hotels/${hotelId}/availability?${query}`);
}