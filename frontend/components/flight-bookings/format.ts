import { formatAirportTime } from '@/lib/format';
import type { FlightEnd } from '@/lib/types/flight-bookings';

/** Flight-specific wording on top of the shared formatters in `lib/format.ts`. */

export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

/** A departure or arrival in its own airport's time, with the offset (GEN-06). */
export function airportTime(end: FlightEnd): string {
  return `${formatAirportTime(end.utc, end.airport.timeZone)} (UTC${end.utcOffset})`;
}

const STATUS_TEXT: Record<string, string> = {
  PENDING: 'Pending',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
  SUCCEEDED: 'Paid',
};

/** Payment and refund statuses as the user reads them; unknown or missing is a dash. */
export function moneyStatus(status: string | null | undefined): string {
  if (!status) return '—';
  return (
    STATUS_TEXT[status] ?? status.charAt(0) + status.slice(1).toLowerCase()
  );
}
