import Link from 'next/link';
import { AirlineLoadFailed } from '@/components/airline/AirlineLoadFailed';
import { ExportPassengersButton } from '@/components/airline/ExportPassengersButton';
import { FlightStatusBadge } from '@/components/airline/FlightStatusBadge';
import { Badge } from '@/components/ui/Badge';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { getFlightBookings } from '@/lib/api/airline.server';
import { loadForPage } from '@/lib/api/flight-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';
import type { FlightBookingRow } from '@/lib/types/flights';

export const metadata = pageMetadata({ title: 'Flight bookings', noindex: true });

const columns: Column<FlightBookingRow>[] = [
  { header: 'Reference', cell: (b) => <strong>{b.reference}</strong> },
  { header: 'Passengers', cell: (b) => b.passengerNames.join(', ') },
  { header: 'Cabin', cell: (b) => b.cabinClass },
  { header: 'Seats', cell: (b) => b.seats, className: 'text-right' },
  {
    header: 'Status',
    cell: (b) => <Badge tone={b.status === 'Confirmed' ? 'success' : 'danger'}>{b.status}</Badge>,
  },
];

// Dynamic SSR: bookings change as travellers book and cancel, so they are read
// fresh with the moderator's cookies. The page number lives in the URL.
export default async function FlightBookingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const raw = (await searchParams).page;
  const parsed = Number(Array.isArray(raw) ? raw[0] : raw);
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  await requireRole(['airline_moderator'], `/airline/flights/${id}/bookings`);
  const loaded = await loadForPage(() => getFlightBookings(id, page));
  if (!loaded.ok) return <main><AirlineLoadFailed reason={loaded.reason} /></main>;
  const { flight, cabins, bookings } = loaded.data;

  return (
    <main className="space-y-6">
      <div>
        <Link href={`/airline/flights/${id}`} className="text-sm text-brand-700 hover:underline">
          Back to the flight
        </Link>
        <h1 className="mt-2 flex flex-wrap items-center gap-3 text-2xl font-semibold text-ink">
          Bookings on {flight.flightNumber}
          <FlightStatusBadge status={flight.status} />
        </h1>
      </div>

      <section aria-labelledby="seats-heading" className="space-y-2">
        <h2 id="seats-heading" className="text-lg font-semibold text-ink">
          Seats remaining
        </h2>
        {cabins.length === 0 ? (
          <p className="text-sm text-ink-muted">This flight has no cabins yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cabins.map((cabin) => (
              <li key={cabin.cabinClass} className="rounded-lg border border-border bg-surface p-3">
                <p className="text-sm text-ink-muted">{cabin.cabinClass}</p>
                <p className="font-medium text-ink">
                  {cabin.seatsRemaining} of {cabin.totalSeats} left
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="bookings-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="bookings-heading" className="text-lg font-semibold text-ink">
            Bookings
          </h2>
          <ExportPassengersButton flightId={id} flightNumber={flight.flightNumber} />
        </div>
        <DataTable
          columns={columns}
          rows={bookings.items}
          keyFor={(b) => b.reference}
          empty={<EmptyState title="No bookings yet" message="Confirmed and cancelled bookings of this flight appear here." />}
        />
        <Pagination
          page={bookings.page}
          total={bookings.total}
          limit={bookings.limit}
          hrefForPage={(p) => `/airline/flights/${id}/bookings?page=${p}`}
        />
      </section>
    </main>
  );
}
