import { api } from '@/lib/api';
import type {
  FavouriteItem,
  FavouriteState,
  FavouriteType,
} from '@/lib/types/favourites';

/** Favourites calls made from the browser (BON-02). The list page loads in `favourites.server.ts`. */

/** Save an active hotel or a public itinerary. 409 ALREADY_FAVOURITE when saved before. */
export function addFavourite(
  type: FavouriteType,
  id: string,
): Promise<FavouriteItem> {
  return api<FavouriteItem>('/favourites', {
    method: 'POST',
    body: JSON.stringify({ type, id }),
  });
}

/** Remove one of my favourites. 404 when it is not saved. */
export function removeFavourite(
  type: FavouriteType,
  id: string,
): Promise<void> {
  return api<void>(`/favourites/${type}/${id}`, { method: 'DELETE' });
}

/** Whether I saved this item (the favourite button's first state). */
export function getFavouriteState(
  type: FavouriteType,
  id: string,
): Promise<FavouriteState> {
  return api<FavouriteState>(
    `/favourites/${type}/${id}`,
    {},
    {
      redirect: false,
    },
  );
}
