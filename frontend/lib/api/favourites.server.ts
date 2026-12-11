import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type { FavouriteItem, FavouriteType } from '@/lib/types/favourites';

/** BON-02: my favourites, newest first, 10 per page; both types when `type` is left out. */
export function listMyFavourites(
  type: FavouriteType | undefined,
  page: number,
): Promise<Paginated<FavouriteItem>> {
  const query = new URLSearchParams({ page: String(page) });
  if (type) query.set('type', type);
  return serverApi<Paginated<FavouriteItem>>(`/favourites?${query}`);
}
