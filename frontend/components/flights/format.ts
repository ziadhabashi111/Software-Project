import type { CabinClass } from '@/lib/types/flight-bookings';

/** `735` minutes as `12h 15m`. */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export interface Passengers {
  adults: number;
  children: number;
  infants: number;
}

export interface Pick {
  flightId: string;
  cabin: CabinClass;
}

/**
 * Where "Book" sends the user: the booking page of the booking module
 * (FLT-19): `/flights/book?outbound=<id>&cabin=<class>` plus, for a round
 * trip, `return=<id>&returnCabin=<class>`, and the passenger counts.
 */
export function bookingHref(
  outbound: Pick,
  returning: Pick | null,
  passengers: Passengers,
): string {
  const query = new URLSearchParams({
    outbound: outbound.flightId,
    cabin: outbound.cabin,
  });
  if (returning) {
    query.set('return', returning.flightId);
    query.set('returnCabin', returning.cabin);
  }
  query.set('adults', String(passengers.adults));
  query.set('children', String(passengers.children));
  query.set('infants', String(passengers.infants));
  return `/flights/book?${query.toString()}`;
}
