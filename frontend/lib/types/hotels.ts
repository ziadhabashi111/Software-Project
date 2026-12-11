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

/**
 * Hotel moderator types (HTL-01, 03 to 06, 08 to 10), copied from the backend
 * views in `backend/src/hotels/hotel-view.ts`, `room-view.ts`, `room-status.ts`
 * and `rooms.service.ts` (AvailabilityView). Check Swagger before changing them.
 */

/** Limits the backend enforces; the forms check them first for a fast message. */
export const HOTEL_LIMITS = {
  photos: 5,
  photoBytes: 5 * 1024 * 1024,
  amenities: 30,
  amenityLength: 40,
  descriptionLength: 2000,
  cancellationTiers: 20,
  /** GET /hotels/:id/availability shows at most this many nights. */
  calendarNights: 62,
} as const;

export interface HotelPhoto {
  id: string;
  url: string;
}

export interface CancellationTier {
  /** Whole days before check-in (>= 0), unique within the policy. */
  daysBefore: number;
  /** 0 to 100. */
  refundPercent: number;
}

/** `GET /hotels/:id` as the hotel's own moderator sees it (HotelView). */
export interface ModeratorHotel {
  id: string;
  name: string;
  address: string;
  /** City id from the reference list, e.g. `cairo`. */
  city: string;
  /** Two-letter country code. */
  country: string;
  description?: string;
  starClass: number;
  amenities: string[];
  photos: HotelPhoto[];
  /** HH:mm */
  checkInTime: string;
  /** HH:mm */
  checkOutTime: string;
  /** False when an admin deactivated the hotel (ACC-15). */
  isActive: boolean;
  /** Longest notice first. */
  cancellationPolicy: CancellationTier[];
  rating: { averageRating: number | null; ratingCount: number };
}

/** Body of `PATCH /hotels/:id`: only the fields that change. */
export interface UpdateHotelInput {
  name?: string;
  address?: string;
  description?: string;
  starClass?: number;
  amenities?: string[];
}

/** Body of `PUT /hotels/:id/policies`: the parts to set. */
export interface HotelPoliciesInput {
  checkInTime?: string;
  checkOutTime?: string;
  /** Replaces the whole list. */
  tiers?: CancellationTier[];
}

/** A run of days, both ends included, `YYYY-MM-DD`. */
export interface DateRange {
  from: string;
  to: string;
}

export interface RoomRange extends DateRange {
  id: string;
}

/** One room (RoomView). */
export interface ModeratorRoom {
  id: string;
  hotelId: string;
  name: string;
  type?: string;
  beds: number;
  maxOccupancy: number;
  /** Platform currency (USD). */
  pricePerNight: number;
  isActive: boolean;
  /** Bookable ranges, earliest first. */
  availability: RoomRange[];
  /** Blocked ranges, earliest first. */
  blocked: RoomRange[];
}

/** Body of `POST /hotels/:id/rooms`. */
export interface CreateRoomInput {
  name: string;
  type?: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
}

/** Body of `PATCH /hotels/:id/rooms/:roomId` (the name cannot change). */
export type UpdateRoomInput = Partial<Omit<CreateRoomInput, 'name'>>;

export type NightStatus = 'Available' | 'Booked' | 'Blocked';

/** Why a night is Blocked. */
export type BlockedReason = 'BLOCKED' | 'DEACTIVATED' | 'NOT_OFFERED';

export interface RoomNight {
  /** `YYYY-MM-DD` */
  date: string;
  status: NightStatus;
  /** Booked only: null while the reservation is an unpaid hold. */
  reference?: string | null;
  reservationId?: string;
  /** Blocked only. */
  reason?: BlockedReason;
}

/** `GET /hotels/:id/availability?from&to&page` (HTL-08): one page of rooms. */
export interface RoomStatusView {
  hotelId: string;
  from: string;
  to: string;
  rooms: { roomId: string; name: string; nights: RoomNight[] }[];
  total: number;
  page: number;
  limit: number;
}