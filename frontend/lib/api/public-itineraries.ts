import { api } from '@/lib/api';
import type { Paginated } from '@/lib/types/common';
import type {
  PublicItineraryListItem,
  PublicItinerarySearch,
  PublicItineraryView,
} from '@/lib/types/public-itineraries';
import { isrGet, publicGet, queryString } from './public-content';

/** ITN-21 (dynamic SSR): search public itineraries. */
export function searchPublicItineraries(
  search: PublicItinerarySearch,
): Promise<Paginated<PublicItineraryListItem>> {
  return publicGet(`/itineraries/public/search${queryString({ ...search })}`);
}

/** ITN-21 (ISR): a public itinerary; null when private, hidden or missing. */
export function getPublicItinerary(
  id: string,
): Promise<PublicItineraryView | null> {
  return isrGet<PublicItineraryView>(
    `/itineraries/public/${encodeURIComponent(id)}`,
  );
}

/** ITN-21: copy a public itinerary into a new private one of mine. */
export function cloneItinerary(id: string): Promise<{ id: string }> {
  return api<{ id: string }>(`/itineraries/${id}/clone`, { method: 'POST' });
}

/** BLG-13: my itineraries for the post editor's picker (10 per page). */
export function listMyItineraries(page: number): Promise<
  Paginated<{
    id: string;
    title: string;
    countries: string[];
    startDate: string;
    dayCount: number;
    visibility: 'public' | 'private';
  }>
> {
  return api(`/itineraries${queryString({ page })}`);
}
