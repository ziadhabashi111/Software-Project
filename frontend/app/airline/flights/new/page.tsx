import { FlightForm } from '@/components/airline/FlightForm';
import { getAirports } from '@/lib/api/flights.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'New flight', noindex: true });

// Dynamic SSR shell (the guard reads the login cookie); the form is a client island.
export default async function NewFlightPage() {
  await requireRole(['airline_moderator'], '/airline/flights/new');
  const airports = await getAirports();
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold text-ink">New flight</h1>
      <p className="text-sm text-ink-muted">
        Enter each time as it is at that airport. You add the cabins and prices
        on the next page, and travellers can book once there is at least one.
      </p>
      <FlightForm airports={airports} />
    </main>
  );
}
