import type { BookingStatus } from '@/lib/types/common';

/** Linked-booking types for the editor (ITN-27). Mirrors the backend view. */

export type LinkedBookingType = 'flight' | 'hotel';

export interface LinkedBookingView {
  id: string;
  bookingType: LinkedBookingType;
  bookingId: string;
  dayId: string;
  /** The day's position (from 1), or null if the day no longer exists. */
  dayNumber: number | null;
  reference: string | null;
  title: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  amount: number;
  currency: string;
  /** False once the booking is cancelled or expired: it stops feeding the budget. */
  counted: boolean;
}

export interface LinkBookingRequest {
  bookingType: LinkedBookingType;
  bookingId: string;
  dayId: string;
}

/** One of the user's own bookings, shown in the attach picker. */
export interface BookingOption {
  id: string;
  type: LinkedBookingType;
  label: string;
}
