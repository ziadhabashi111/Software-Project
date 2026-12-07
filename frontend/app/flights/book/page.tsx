import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookingFlow,
  type FlightChoice,
} from '@/components/flight-bookings/BookingFlow';
import { readApiError } from '@/components/flight-bookings/api-error';
import { getBookableFlight } from '@/lib/api/flight-bookings';
import {
  CABIN_CLASSES,
  type CabinClass,
  type PassengerType,
} from '@/lib/types/flight-bookings';

export const metadata: Metadata = {
  title: 'Book your flight',
  robots: { index: false },
};

// Dynamic SSR: seats and prices change per request, so the flights are fetched fresh.
export const dynamic = 'force-dynamic';

type Search = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

function count(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 9
    ? parsed
    : fallback;
}

function Unavailable({ message }: { message: string }) {
  return (
    <main>
      <h1>Book your flight</h1>
      <p role="alert">{message}</p>
      <p>
        <Link href="/flights">Search flights</Link>
      </p>
    </main>
  );
}

/** Loads one chosen flight and checks it can be booked in that cabin. */
async function loadChoice(
  flightId: string,
  cabin: string | undefined,
): Promise<FlightChoice | string> {
  const cabinClass = CABIN_CLASSES.find((c) => c === cabin) as
    CabinClass | undefined;
  if (!cabinClass)
    return 'Choose a cabin for this flight from the search results.';
  try {
    const flight = await getBookableFlight(flightId);
    if (flight.status !== 'Scheduled') {
      return `Flight ${flight.flightNumber} can no longer be booked.`;
    }
    if (!flight.cabins.some((c) => c.cabinClass === cabinClass)) {
      return `Flight ${flight.flightNumber} has no ${cabinClass} cabin.`;
    }
    return { flight, cabinClass };
  } catch (error) {
    const { status } = readApiError(error);
    if (status >= 400 && status < 500) {
      return 'This flight is not available. It may have been removed.';
    }
    throw error;
  }
}

/**
 * /flights/book?outbound=<flightId>&cabin=<class>[&return=<flightId>&returnCabin=<class>]
 *              [&adults=1&children=0&infants=0]
 */
export default async function BookFlightPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const outboundId = first(params.outbound);
  const returnId = first(params.return);
  if (!outboundId) {
    return (
      <Unavailable message="Choose a flight from the search results first." />
    );
  }

  const [outbound, returning] = await Promise.all([
    loadChoice(outboundId, first(params.cabin)),
    returnId
      ? loadChoice(returnId, first(params.returnCabin) ?? first(params.cabin))
      : Promise.resolve(null),
  ]);
  if (typeof outbound === 'string') return <Unavailable message={outbound} />;
  if (typeof returning === 'string') return <Unavailable message={returning} />;

  const adults = Math.max(1, count(first(params.adults), 1));
  const children = count(first(params.children), 0);
  const infants = count(first(params.infants), 0);
  const initialTypes: PassengerType[] = [
    ...Array<PassengerType>(adults).fill('adult'),
    ...Array<PassengerType>(children).fill('child'),
    ...Array<PassengerType>(infants).fill('infant'),
  ].slice(0, 9);

  const route = (choice: FlightChoice) =>
    `${choice.flight.departure.airport.iataCode} to ${choice.flight.arrival.airport.iataCode}, ${choice.flight.departure.localDate} ${choice.flight.departure.localTime}, ${choice.cabinClass}`;

  return (
    <main>
      <h1>Book your flight</h1>
      <p>
        Outbound: {outbound.flight.airline.name} {outbound.flight.flightNumber},{' '}
        {route(outbound)}
      </p>
      {returning && (
        <p>
          Return: {returning.flight.airline.name}{' '}
          {returning.flight.flightNumber}, {route(returning)}
        </p>
      )}
      <BookingFlow
        outbound={outbound}
        returning={returning}
        initialTypes={initialTypes}
      />
    </main>
  );
}
