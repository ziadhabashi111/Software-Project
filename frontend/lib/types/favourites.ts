/**
 * Types for the favourites endpoints (BON-02), written from the backend
 * views in `backend/src/favourites/favourite-view.ts`.
 */

import type { HotelSummary } from './hotels';
import type { PublicItineraryListItem } from './public-itineraries';

export type FavouriteType = 'hotel' | 'itinerary';

/**
 * A saved hotel has the same fields as a search result without the price, and
 * a saved itinerary the same as a row of the public list, so the favourites
 * page reuses `HotelCard` and `PublicItineraryCard`.
 */
export type FavouriteHotel = HotelSummary;
export type FavouriteItinerary = PublicItineraryListItem;

interface Saved {
  /** The hotel's or the itinerary's id. */
  id: string;
  savedAt: string;
}

/** One entry of GET /favourites. */
export type FavouriteItem =
  | (Saved & { type: 'hotel'; hotel: FavouriteHotel })
  | (Saved & { type: 'itinerary'; itinerary: FavouriteItinerary });

/** GET /favourites/:type/:id. */
export interface FavouriteState {
  type: FavouriteType;
  id: string;
  saved: boolean;
}
