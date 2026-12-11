import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { FlightCard } from '@/components/flights/FlightCard';
import { FlightPolicies } from '@/components/flights/FlightPolicies';
import { bookingHref } from '@/components/flights/format';
import { ApiRequestError } from '@/lib/api';
import { getFlightDetails } from '@/lib/api/flights.server';
import { pageMetadata } from '@/lib/seo';

// Dynamic SSR: seats remaining and prices change, so the flight is read on
// every request. The page is public (guests can look), and identifies itself
// in the path, so a pasted link or a refresh loads it again.
export const dynamic = 'force-dynamic';

/** One read per request, shared by the metadata and the page. */
const loadFlight = cache(async (id: string) => {
  try {
    return await getFlightDetails(id);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    throw error;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const flight = await loadFlight(id);
  return pageMetadata({
    title: `${flight.airline.name} ${flight.flightNumber}: ${flight.departure.airport.iataCode} to ${flight.arrival.airport.iataCode}`,
    description: `Flight ${flight.flightNumber} from ${flight.departure.airport.name} to ${flight.arrival.airport.name}.`,
    path: `/flights/${id}`,
  });
}

export default async function FlightPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const flight = await loadFlight(id);
  const bookable = flight.status === 'Scheduled';

  return (
    <main className="space-y-6">
      <div>
        <Link href="/flights" className="text-sm text-brand-700 hover:underline">
          Back to search
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-ink">
          {flight.departure.airport.iataCode} to {flight.arrival.airport.iataCode}
        </h1>
      </div>
      {!bookable && (
        <p role="status" className="rounded-md bg-warning-bg px-3 py-2 text-sm text-warning">
          This flight is {flight.status.toLowerCase()} and can no longer be booked.
        </p>
      )}
      <FlightCard
        flight={flight}
        hideDetailsLink
        action={
          bookable
            ? (cabin) => (
                <Link
                  href={bookingHref(
                    { flightId: flight.id, cabin: cabin.cabinClass },
                    null,
                    { adults: 1, children: 0, infants: 0 },
                  )}
                  className="inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  Book
                </Link>
              )
            : undefined
        }
      />
      <FlightPolicies
        baggage={flight.baggagePolicy}
        tiers={flight.cancellationPolicy}
      />
    </main>
  );
}
