import { ApiRequestError } from '@/lib/api';
import type { Tone } from '@/lib/format';
import type { BlockedReason, NightStatus } from '@/lib/types/hotels';

/** Small helpers shared by the hotel moderator pages (HTL-01 to 10). */

export const pageTitleClassName = 'text-2xl font-semibold text-ink';
export const sectionClassName =
  'rounded-lg border border-border bg-surface p-4 sm:p-6';
export const sectionTitleClassName = 'text-lg font-semibold text-ink';
export const linkClassName = 'text-brand-700 hover:underline';

/** The message to show for a failed request. Business conflicts keep the backend's text. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 403) return 'You can only manage your own hotel.';
    if (error.status === 429) {
      return 'Too many requests. Please wait a moment and try again.';
    }
    if (error.status >= 500) return 'The server had a problem. Please try again.';
    return error.message;
  }
  return 'Could not reach the server. Check your connection and try again.';
}

/**
 * Field path to its first message, to show next to the input (GEN-02).
 * Nested paths keep their index (`tiers.0.daysBefore`) so a row can find its own.
 */
export function fieldMessages(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const item of error.fieldErrors) {
      if (item.messages.length > 0 && !fields[item.field]) {
        fields[item.field] = item.messages[0];
      }
    }
  }
  return fields;
}

/** The label and tone for one night in the room status calendar (HTL-08). */
export function nightStatusBadge(
  status: NightStatus,
  reason?: BlockedReason,
): { label: string; short: string; tone: Tone } {
  switch (status) {
    case 'Available':
      return { label: 'Available', short: 'A', tone: 'success' };
    case 'Booked':
      return { label: 'Booked', short: 'B', tone: 'info' };
    case 'Blocked':
      switch (reason) {
        case 'DEACTIVATED':
          return { label: 'Room deactivated', short: 'D', tone: 'neutral' };
        case 'NOT_OFFERED':
          return { label: 'Not offered', short: '–', tone: 'neutral' };
        default:
          return { label: 'Blocked', short: 'X', tone: 'warning' };
      }
    default:
      return { label: status, short: '?', tone: 'neutral' };
  }
}

/** Today as `YYYY-MM-DD` (UTC, the way the backend stores nights). */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Add days to a `YYYY-MM-DD` date without crossing time zones. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both `YYYY-MM-DD`). */
export function daysBetween(from: string, to: string): number {
  const [a, b] = [from, to].map((v) => {
    const [y, m, d] = v.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86_400_000);
}

export const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A quick check before sending a range; the backend checks again. */
export function checkRange(from: string, to: string): string | null {
  if (!DATE_ONLY.test(from) || !DATE_ONLY.test(to)) {
    return 'Choose both the first and the last day.';
  }
  if (to < from) return 'The last day cannot be before the first day.';
  return null;
}