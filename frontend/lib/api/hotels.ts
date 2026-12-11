import { api, apiBlob } from '@/lib/api';
import type { ItineraryHotelSearch } from '@/lib/types/hotels';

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
