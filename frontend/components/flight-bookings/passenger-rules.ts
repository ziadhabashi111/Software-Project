import type { PassengerType } from '@/lib/types/flight-bookings';

/**
 * FLT-12 / FLT-19, mirroring the backend: the type is decided by the age on
 * the outbound's local departure date (adult 12+, child 2-11, infant under 2).
 * These are hints for the user; the backend makes the real check.
 */
export const MAX_PASSENGERS = 9;

type Ymd = { y: number; m: number; d: number };

/** Parses YYYY-MM-DD without a time zone, so the day never shifts. */
function parseYmd(value: string): Ymd | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

export function ageOn(dateOfBirth: string, travelDate: string): number | null {
  const born = parseYmd(dateOfBirth);
  const on = parseYmd(travelDate);
  if (!born || !on) return null;
  const hadBirthday = on.m > born.m || (on.m === born.m && on.d >= born.d);
  return on.y - born.y - (hadBirthday ? 0 : 1);
}

export function passengerTypeFor(
  dateOfBirth: string,
  travelDate: string,
): PassengerType | null {
  const age = ageOn(dateOfBirth, travelDate);
  if (age === null || age < 0) return null;
  if (age >= 12) return 'adult';
  if (age >= 2) return 'child';
  return 'infant';
}

/** At least one adult, and no more infants than adults. */
export function passengerMixError(types: PassengerType[]): string | null {
  const adults = types.filter((t) => t === 'adult').length;
  const infants = types.filter((t) => t === 'infant').length;
  if (adults < 1) return 'At least one adult is required.';
  if (infants > adults) return 'There cannot be more infants than adults.';
  return null;
}
