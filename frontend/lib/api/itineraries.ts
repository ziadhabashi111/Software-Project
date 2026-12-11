import { api } from '@/lib/api';
import type { Paginated } from '@/lib/types/common';
import type {
  ActivityView,
  CityOption,
  CountryOption,
  CreateActivityRequest,
  CreateDayRequest,
  CreateItineraryRequest,
  ItineraryView,
  UpdateActivityRequest,
  UpdateDayRequest,
  UpdateItineraryRequest,
} from '@/lib/types/itineraries';

/** Browser calls for the itinerary editor. Reads that render a page live in
 *  itineraries.server.ts; everything here is a mutation or a picker lookup. */

/** GET /itineraries/:id — re-read after an activity or image change, whose
 *  response is a single activity, so the days, groups and subtotals refresh. */
export function reloadItinerary(id: string): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}`);
}

// --- itinerary (ITN-01, 03, 05, 20) ---

export function createItinerary(
  body: CreateItineraryRequest,
): Promise<ItineraryView> {
  return api<ItineraryView>('/itineraries', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateItinerary(
  id: string,
  body: UpdateItineraryRequest,
): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/** The dialog has asked already; the backend refuses a delete without it. */
export function deleteItinerary(id: string): Promise<void> {
  return api<void>(`/itineraries/${id}?confirm=true`, { method: 'DELETE' });
}

// --- days (ITN-07, ITN-08) ---

export function addDay(
  id: string,
  body: CreateDayRequest,
): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}/days`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateDay(
  id: string,
  dayId: string,
  body: UpdateDayRequest,
): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}/days/${dayId}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/** The dialog has asked already; the backend refuses a delete without it. */
export function deleteDay(id: string, dayId: string): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}/days/${dayId}?confirm=true`, {
    method: 'DELETE',
  });
}

/** Move one day to a new 1-based position; days renumber and regroup. */
export function moveDay(
  id: string,
  dayId: string,
  position: number,
): Promise<ItineraryView> {
  return api<ItineraryView>(`/itineraries/${id}/days/reorder`, {
    method: 'PATCH',
    body: JSON.stringify({ dayId, position }),
  });
}

// --- activities (ITN-09, ITN-10) ---

export function addActivity(
  id: string,
  dayId: string,
  body: CreateActivityRequest,
): Promise<ActivityView> {
  return api<ActivityView>(`/itineraries/${id}/days/${dayId}/activities`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateActivity(
  activityId: string,
  body: UpdateActivityRequest,
): Promise<ActivityView> {
  return api<ActivityView>(`/activities/${activityId}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function deleteActivity(activityId: string): Promise<void> {
  return api<void>(`/activities/${activityId}`, { method: 'DELETE' });
}

// --- activity images (ITN-12, GEN-08) ---

/** Multipart upload; the field name is "images". Returns the activity. */
export function addActivityImages(
  activityId: string,
  files: File[],
): Promise<ActivityView> {
  const form = new FormData();
  for (const file of files) form.append('images', file);
  return api<ActivityView>(`/activities/${activityId}/images`, {
    method: 'POST',
    body: form,
  });
}

export function deleteActivityImage(
  activityId: string,
  imageId: string,
): Promise<ActivityView> {
  return api<ActivityView>(`/activities/${activityId}/images/${imageId}`, {
    method: 'DELETE',
  });
}

// --- reference data for the pickers (GEN-12) ---

/** The page size is fixed at 10 for every list (GEN-05), so these loop. The
 *  reference dataset is small, so it is a handful of requests, done once. */
async function fetchAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  for (;;) {
    const res = await api<Paginated<T>>(`${path}?page=${page}&limit=10`);
    items.push(...res.items);
    if (items.length >= res.total || res.items.length === 0) break;
    page += 1;
  }
  return items;
}

export function listCountries(): Promise<CountryOption[]> {
  return fetchAll<CountryOption>('/countries');
}

export function listCities(): Promise<CityOption[]> {
  return fetchAll<CityOption>('/cities');
}
