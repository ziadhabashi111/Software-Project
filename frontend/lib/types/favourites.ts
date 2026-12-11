/**
 * Types for the favourites endpoints (BON-02), written from the backend
 * views in `backend/src/favourites/favourite-view.ts`.
 */

export type FavouriteType = 'hotel' | 'itinerary';

/** The parts of a hotel a favourites card shows. */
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

/** The parts of a public itinerary a favourites card shows. */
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
