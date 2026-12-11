import Link from 'next/link';
import { AirlineLoadFailed } from '@/components/airline/AirlineLoadFailed';
import { CabinManager } from '@/components/airline/CabinManager';
import { CancelFlightButton } from '@/components/airline/CancelFlightButton';
import { FlightForm } from '@/components/airline/FlightForm';
import { FlightStatusBadge } from '@/components/airline/FlightStatusBadge';
import { FlightCard } from '@/components/flights/FlightCard';
import { getFlightDetails, getAirports } from '@/lib/api/flights.server';
import { loadForPage } from '@/lib/api/flight-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Manage flight', noindex: true });

// Dynamic SSR: the moderator's own flight, read fresh on every request (seats
// move as travellers book). The forms and the cancel button are client islands.
export default async function ManageFlightPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await requireRole(['airline_moderator'], `/airline/flights/${id}`);
  if (viewer.status === 'expired') {
    return <main><AirlineLoadFailed reason="session" /></main>;
  }
  const loaded = await loadForPage(() => getFlightDetails(id));
  if (!loaded.ok) return <main><AirlineLoadFailed reason={loaded.reason} /></main>;

  const flight = loaded.data;
  // The backend refuses another airline's moderator; the page says so too.
  if (flight.airline.id !== viewer.user.providerId) {
    return <main><AirlineLoadFailed reason="forbidden" /></main>;
  }
  const airports = await getAirports();
  const editable = flight.status === 'Scheduled';

  return (
    <main className="space-y-6">
      <div>
        <Link href="/airline/flights" className="text-sm text-brand-700 hover:underline">
          Back to my flights
        </Link>
        <h1 className="mt-2 flex flex-wrap items-center gap-3 text-2xl font-semibold text-ink">
          {flight.flightNumber}
          <FlightStatusBadge status={flight.status} />
        </h1>
      </div>
      <FlightCard flight={flight} hideDetailsLink />
      <p className="text-sm">
        <Link href={`/airline/flights/${flight.id}/bookings`} className="text-brand-700 hover:underline">
          See the bookings and export the passenger list
        </Link>
      </p>
      <CabinManager flightId={flight.id} cabins={flight.cabins} editable={editable} />
      {editable ? (
        <section aria-labelledby="edit-heading" className="space-y-3">
          <h2 id="edit-heading" className="text-lg font-semibold text-ink">
            Times and airports
          </h2>
          <FlightForm airports={airports} flight={flight} />
        </section>
      ) : (
        <p role="status" className="rounded-md bg-surface-muted px-3 py-2 text-sm text-ink-muted">
          A {flight.status.toLowerCase()} flight can no longer be edited.
        </p>
      )}
      {editable && (
        <section aria-labelledby="cancel-heading" className="space-y-2">
          <h2 id="cancel-heading" className="text-lg font-semibold text-ink">
            Cancel
          </h2>
          <CancelFlightButton flightId={flight.id} flightNumber={flight.flightNumber} />
        </section>
      )}
    </main>
  );
}
