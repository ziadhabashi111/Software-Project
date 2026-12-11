import type { RatingSummary } from '../hotel-bookings/review-view';
import { FavouriteType } from './schemas/favourite.schema';

/**
 * A hotel as a list card shows it: the same fields as a search result
 * (HTL-11) without the price, so the frontend reuses its hotel card.
 */
export interface FavouriteHotel {
  id: string;
  name: string;
  address: string;
  /** City id and country code from the predefined lists (GEN-12). */
  city: string;
  country: string;
  starClass: number;
  amenities: string[];
  /** The first photo, or null when the hotel has none. */
  photo: string | null;
  rating: RatingSummary;
}

/**
 * A public itinerary as a list card shows it: the same fields as the public
 * list (ITN-21), so the frontend reuses its itinerary card.
 */
export interface FavouriteItinerary {
  id: string;
  title: string;
  countries: string[];
  /** YYYY-MM-DD. */
  startDate: string;
  dayCount: number;
  author: { id: string; name: string };
  updatedAt: string;
}

interface Saved {
  /** The hotel's or the itinerary's id. */
  id: string;
  savedAt: string;
}

/** One entry of my favourites (BON-02). */
export type FavouriteItem =
  | (Saved & { type: FavouriteType.HOTEL; hotel: FavouriteHotel })
  | (Saved & {
      type: FavouriteType.ITINERARY;
      itinerary: FavouriteItinerary;
    });

/** `GET /api/favourites/:type/:id`: whether I saved this item. */
export interface FavouriteState {
  type: FavouriteType;
  id: string;
  saved: boolean;
}
