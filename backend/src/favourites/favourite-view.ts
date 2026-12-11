import { FavouriteType } from './schemas/favourite.schema';

/** The parts of a hotel a favourites card shows (HTL-02 has the rest). */
export interface FavouriteHotel {
  id: string;
  name: string;
  /** City id and country code from the predefined lists (GEN-12). */
  city: string;
  country: string;
  starClass: number;
  /** The first photo, or null when the hotel has none. */
  photoUrl: string | null;
}

/** The parts of a public itinerary a favourites card shows (ITN-21 has the rest). */
export interface FavouriteItinerary {
  id: string;
  title: string;
  countries: string[];
  /** YYYY-MM-DD. */
  startDate: string;
  dayCount: number;
  author: { id: string; name: string };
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
