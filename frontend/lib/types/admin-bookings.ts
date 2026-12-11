import type { BookingStatus } from './common';

/** Types for the admin booking list (ACC-17). Mirrors the backend AdminBookingRow. */

/** `type` filter of `GET /admin/bookings`: which kind of provider booked. */
export type AdminBookingType = 'flight' | 'hotel';

export const ADMIN_BOOKING_TYPES: AdminBookingType[] = ['flight', 'hotel'];

export const ADMIN_BOOKING_STATUSES: BookingStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
];

/** One row of `GET /admin/bookings`, newest first. */
export interface AdminBookingRow {
  id: string;
  reference: string;
  type: AdminBookingType;
  user: { id: string; name?: string; email?: string };
  /** The airline or hotel. */
  provider: { id: string; name: string };
  /** Departure or check-in (ISO timestamp). */
  startDate: string;
  /** Arrival or check-out (ISO timestamp). */
  endDate?: string;
  amount: number;
  currency: string;
  status: BookingStatus;
  createdAt: string;
}

/** The filters of `GET /admin/bookings`. `from` and `to` are `YYYY-MM-DD`. */
export interface AdminBookingFilters {
  type?: AdminBookingType;
  status?: BookingStatus;
  from?: string;
  to?: string;
  page?: number;
}
