import { api, apiBlob } from '@/lib/api';
import type {
  CreateRoomInput,
  DateRange,
  HotelPoliciesInput,
  ItineraryHotelSearch,
  ModeratorHotel,
  ModeratorRoom,
  UpdateHotelInput,
  UpdateRoomInput,
} from '@/lib/types/hotels';

/** Hotel calls made from the browser. Page loads are in `hotels.server.ts`. */

/** ITN-25: hotels for one city group of my itinerary; `group` counts from 1. */
export function searchItineraryHotels(
  itineraryId: string,
  params: { group: number; guests: string; rooms: string; page: number },
): Promise<ItineraryHotelSearch> {
  const query = new URLSearchParams({
    group: String(params.group),
    guests: params.guests,
    rooms: params.rooms,
    page: String(params.page),
  });
  return api<ItineraryHotelSearch>(
    `/itineraries/${itineraryId}/hotels?${query}`,
  );
}

/** ITN-28: the itinerary as a PDF (the full copy for its owner, else the public one). */
export function downloadItineraryPdf(
  itineraryId: string,
): Promise<{ blob: Blob; filename: string }> {
  return apiBlob(`/itineraries/${itineraryId}/pdf`);
}


/** Hotel moderator writes from the browser (HTL-01, 03 to 06, 09, 10). */

const json = (body: unknown) => JSON.stringify(body);
const rooms = (hotelId: string) => `/hotels/${hotelId}/rooms`;

/** HTL-01: edit the profile; send only what changes. */
export function updateHotel(
  hotelId: string,
  input: UpdateHotelInput,
): Promise<ModeratorHotel> {
  return api<ModeratorHotel>(`/hotels/${hotelId}`, {
    method: 'PATCH',
    body: json(input),
  });
}

/** HTL-09, HTL-10: check-in/out times and the whole list of cancellation tiers. */
export function setHotelPolicies(
  hotelId: string,
  input: HotelPoliciesInput,
): Promise<ModeratorHotel> {
  return api<ModeratorHotel>(`/hotels/${hotelId}/policies`, {
    method: 'PUT',
    body: json(input),
  });
}

/** HTL-01, GEN-08: multipart field `images`, JPG/PNG up to 5 MB, 5 per hotel. */
export function addHotelPhotos(
  hotelId: string,
  files: File[],
): Promise<ModeratorHotel> {
  const form = new FormData();
  for (const file of files) form.append('images', file);
  return api<ModeratorHotel>(`/hotels/${hotelId}/images`, {
    method: 'POST',
    body: form,
  });
}

export function removeHotelPhoto(
  hotelId: string,
  photoId: string,
): Promise<ModeratorHotel> {
  return api<ModeratorHotel>(`/hotels/${hotelId}/images/${photoId}`, {
    method: 'DELETE',
  });
}

/** HTL-03 */
export function createRoom(
  hotelId: string,
  input: CreateRoomInput,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(rooms(hotelId), {
    method: 'POST',
    body: json(input),
  });
}

/** HTL-05 */
export function updateRoom(
  hotelId: string,
  roomId: string,
  input: UpdateRoomInput,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}`, {
    method: 'PATCH',
    body: json(input),
  });
}

/** HTL-06: 409 ROOM_RESERVED while it is taken tonight or later. */
export function deactivateRoom(
  hotelId: string,
  roomId: string,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}/deactivate`, {
    method: 'PATCH',
  });
}

export function reactivateRoom(
  hotelId: string,
  roomId: string,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}/reactivate`, {
    method: 'PATCH',
  });
}

/** 204; 409 ROOM_HAS_RESERVATIONS once the room was ever reserved. */
export function deleteRoom(hotelId: string, roomId: string): Promise<void> {
  return api<void>(`${rooms(hotelId)}/${roomId}`, { method: 'DELETE' });
}

/** HTL-04: add a bookable range (must not overlap another). */
export function addAvailability(
  hotelId: string,
  roomId: string,
  range: DateRange,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}/availability`, {
    method: 'POST',
    body: json(range),
  });
}

/** HTL-05: move or resize a range; 409 AVAILABILITY_IN_USE if it drops a held night. */
export function updateAvailability(
  hotelId: string,
  roomId: string,
  rangeId: string,
  range: DateRange,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(
    `${rooms(hotelId)}/${roomId}/availability/${rangeId}`,
    { method: 'PATCH', body: json(range) },
  );
}

export function removeAvailability(
  hotelId: string,
  roomId: string,
  rangeId: string,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(
    `${rooms(hotelId)}/${roomId}/availability/${rangeId}`,
    { method: 'DELETE' },
  );
}

/** HTL-06: 409 ROOM_RESERVED if a reservation or live hold overlaps. */
export function blockDates(
  hotelId: string,
  roomId: string,
  range: DateRange,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}/blocks`, {
    method: 'POST',
    body: json(range),
  });
}

export function liftBlock(
  hotelId: string,
  roomId: string,
  blockId: string,
): Promise<ModeratorRoom> {
  return api<ModeratorRoom>(`${rooms(hotelId)}/${roomId}/blocks/${blockId}`, {
    method: 'DELETE',
  });
}