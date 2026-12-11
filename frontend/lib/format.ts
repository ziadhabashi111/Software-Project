import type { BookingStatus, Role, UserStatus } from './types/common';

const DASH = '—';

/**
 * One formatter set for the whole app (shell). Uses `Intl` only — no date or
 * number library. Never format inline in a component.
 */

/** Money in major units (for example 129.5). A missing value is a dash, never $0. */
export function formatMoney(
  amount: number | null | undefined,
  currency = 'USD',
): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return DASH;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * A date-only value (`YYYY-MM-DD`: check-in, start date, date of birth). Parsed
 * from its parts so it never shifts a day across time zones.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return DASH;
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const date = parts
    ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return DASH;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** A full timestamp (date + time) in the viewer's zone, for audit-style logs. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return DASH;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return DASH;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * A flight time in ITS airport's zone (GEN-06). Pass the airport's IANA zone,
 * never the viewer's: `new Date(x).toLocaleString()` would use the browser's zone.
 */
export function formatAirportTime(
  iso: string | null | undefined,
  timeZone: string,
): string {
  if (!iso) return DASH;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return DASH;
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** The label and colour tone for a booking status. One map, used everywhere. */
export function bookingStatusBadge(status: BookingStatus): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'Confirmed', tone: 'success' };
    case 'COMPLETED':
      return { label: 'Completed', tone: 'info' };
    case 'PENDING_PAYMENT':
      return { label: 'Pending payment', tone: 'warning' };
    case 'EXPIRED':
      return { label: 'Expired', tone: 'neutral' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'danger' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

/** The label for a role. One map, used by every admin and profile view. */
export function roleLabel(role: Role): string {
  switch (role) {
    case 'user':
      return 'Traveller';
    case 'admin':
      return 'Admin';
    case 'airline_moderator':
      return 'Airline moderator';
    case 'hotel_moderator':
      return 'Hotel moderator';
    default:
      return role;
  }
}

/** The label and colour tone for an account status (ACC-12, ACC-16). */
export function accountStatusBadge(status: UserStatus): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case 'active':
      return { label: 'Active', tone: 'success' };
    case 'suspended':
      return { label: 'Suspended', tone: 'warning' };
    case 'deactivated':
      return { label: 'Deactivated', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}
