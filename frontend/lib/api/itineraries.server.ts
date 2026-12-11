import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type { ItinerarySummary, ItineraryView } from '@/lib/types/itineraries';

/** Reads for the itinerary pages, run on the server with the user's cookies. */

/** GET /itineraries — a page of my own itineraries (ITN-01), newest first. */
export function listMyItineraries(
  page: number,
): Promise<Paginated<ItinerarySummary>> {
  return serverApi<Paginated<ItinerarySummary>>(`/itineraries?page=${page}`);
}

/** GET /itineraries/:id — one itinerary I own, with days, groups and activities. */
export function getItinerary(id: string): Promise<ItineraryView> {
  return serverApi<ItineraryView>(`/itineraries/${id}`);
}
