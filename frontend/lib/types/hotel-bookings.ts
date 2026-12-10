import type { BookingStatus } from './common';

/**
 * Hotel booking types (HTL-16 to HTL-24), copied from the backend views in
 * `backend/src/hotel-bookings/*-view.ts` and `hotels/hotel-view.ts`.
 */

/** Room prices are in the platform currency; a reservation carries its own. */
export const HOTEL_PRICE_CURRENCY = 'USD';

/** The longest stay one reservation can cover (HTL-18). */
export const MAX_NIGHTS = 30;

/** Children are aged 0 to 17; 18 and over count as adults. */
export const MAX_CHILD_AGE = 17;

export type ReservationGroup = 'upcoming' | 'past' | 'cancelled';

export interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

/** `GET /hotels/:id` (public). Only the fields the booking pages use. */
export interface HotelProfile {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  starClass: number;
  checkInTime: string;
  checkOutTime: string;
  isActive: boolean;
  /** Longest notice first. */
  cancellationPolicy: CancellationTier[];
}

/** One free room from `GET /hotels/:id/rooms/available`. */
export interface AvailableRoom {
  id: string;
  name: string;
  type: string | null;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  /** `pricePerNight` times the nights. */
  totalPrice: number;
}

export interface AvailableRooms {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: AvailableRoom[];
}

/** One room of the body of `POST /hotel-bookings`. */
export interface RoomGuests {
  roomId: string;
  adults: number;
  childrenAges: number[];
}

export interface HotelBookingRequest {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomGuests[];
}

export interface ReservedRoom {
  roomId: string;
  name: string;
  type?: string;
  adults: number;
  childrenAges: number[];
  pricePerNight: number;
  subtotal: number;
}

/** `HotelReservationView`: what every hotel booking endpoint returns. */
export interface HotelReservation {
  id: string;
  /** Assigned on confirmation (HTL-17); null before. */
  reference: string | null;
  hotel: { id: string; name: string };
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: ReservedRoom[];
  guests: { adults: number; children: number };
  totalPrice: number;
  currency: string;
  status: BookingStatus;
  /** Only while Pending Payment: pay before this moment (HTL-18). */
  holdExpiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  payment: { status: string; amount?: number; currency?: string } | null;
  refund: {
    status: string;
    amount?: number;
    percentage?: number;
    currency?: string;
  } | null;
  createdAt: string;
}

/** `GET /hotel-bookings/:id/cancellation` (HTL-21): the refund if cancelled now. */
export interface CancellationPreview {
  reservationId: string;
  checkIn: string;
  daysBeforeCheckIn: number;
  totalPrice: number;
  refundPercent: number;
  refundAmount: number;
  currency: string;
}

/** `POST /hotel-bookings/:id/cancel?confirm=true` (HTL-21). */
export interface CancellationResult {
  reservation: HotelReservation;
  refund: {
    status: string;
    amount?: number;
    percentage?: number;
    currency?: string;
  };
}

/** `GET /bookings/hotel/:id/policies` (PAY-02). */
export interface HotelPoliciesView {
  bookingType: 'hotel';
  cancellationTiers: CancellationTier[];
  stay?: {
    checkIn: string;
    checkOut: string;
    checkInTime?: string;
    checkOutTime?: string;
  };
  accepted: boolean;
  acceptedAt?: string;
}

/** The hotel's answer to a review (HTL-26). */
export interface ReviewReply {
  text: string;
  repliedAt: string;
  editedAt?: string;
}

/** `HotelReviewView` (HTL-23, HTL-24). */
export interface HotelReview {
  id: string;
  reservationId: string;
  hotelId: string;
  rating: number;
  text: string | null;
  /** `id` is null for a deactivated account. */
  author: { id: string | null; name: string };
  isHidden: boolean;
  reply: ReviewReply | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /hotels/:id/reviews` (public, HTL-24). */
export interface HotelReviewsPage {
  averageRating: number | null;
  ratingCount: number;
  items: HotelReview[];
  total: number;
  page: number;
  limit: number;
}

export interface ReviewInput {
  rating: number;
  text?: string | null;
}
