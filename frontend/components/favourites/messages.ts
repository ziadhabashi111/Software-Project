import { ApiRequestError } from '@/lib/api';
import type { FavouriteType } from '@/lib/types/favourites';

/** What to tell the user when a favourites request fails. */
export function favouriteErrorMessage(
  error: unknown,
  type: FavouriteType,
): string {
  if (!(error instanceof ApiRequestError)) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  if (error.status === 404) {
    return type === 'hotel'
      ? 'This hotel is no longer available.'
      : 'This itinerary is no longer public.';
  }
  if (error.status === 403) return 'Only traveller accounts have favourites.';
  return error.message;
}

/** A city id from the predefined list (`new-york`) as a readable name. */
export function placeName(cityId: string): string {
  return cityId
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
