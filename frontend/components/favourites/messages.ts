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
