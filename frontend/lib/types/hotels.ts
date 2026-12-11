import type { HotelProfile } from './hotel-bookings';
import type { BookingStatus, Paginated } from './common';

/**
 * Hotel search and hotel page types (HTL-02, 11, 12, 22, ITN-25), copied from
 * `backend/src/hotels/hotel-view.ts` and `backend/src/hotels/search/`.
 */

export interface HotelRating {
  /** Null when nobody has rated the hotel yet. */
  averageRating: number | null;
  ratingCount: number;
}

/** What a hotel card shows. The price and free rooms exist only for searched dates. */
export interface HotelSummary {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  starClass: number;
  amenities: string[];
  photo: string | null;
  rating: HotelRating;
  /** Per night, of the cheapest room free for the whole stay (HTL-12). */
  pricePerNight?: number;
  freeRooms?: number;
}

/** `GET /hotels/:id` (public): the booking fields plus what the hotel page shows. */
export interface HotelDetails extends HotelProfile {
  description?: string;
  amenities: string[];
  photos: { id: string; url: string }[];
  rating: HotelRating;
}

/** The dates and party a hotel link carries from page to page. */
export interface Stay {
  checkIn: string;
  checkOut: string;
}

export interface City {
  cityId: string;
  name: string;
  countryCode: string;
}

export interface Country {
  code: string;
  name: string;
}

/** One row of `GET /hotels/:id/reservations` (HTL-22). */
export interface ModeratorReservation {
  id: string;
  reference: string | null;
  /** `id` is null for a deactivated account. */
  guest: { id: string | null; name: string };
  rooms: { roomId: string; name: string; adults: number; children: number }[];
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  currency: string;
  status: BookingStatus;
  createdAt: string;
}

/** `GET /itineraries/:id/hotels` (ITN-25). */
export interface ItineraryHotelSearch {
  itineraryId: string;
  group: {
    number: number;
    city: string;
    startDay: number;
    endDay: number;
    startDate: string;
    endDate: string;
  };
  search: Stay & { city: string; guests: number; rooms: number };
  hotels: Paginated<HotelSummary>;
}
