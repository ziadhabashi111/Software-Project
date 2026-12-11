import Link from 'next/link';
import { AirlineLoadFailed } from '@/components/airline/AirlineLoadFailed';
import { FlightStatusBadge } from '@/components/airline/FlightStatusBadge';
import { Badge } from '@/components/ui/Badge';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { listAirlineFlights } from '@/lib/api/airline.server';
import { loadForPage } from '@/lib/api/flight-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { formatAirportTime } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';
import type { FlightStatus, FlightView } from '@/lib/types/flights';

export const metadata = pageMetadata({ title: 'My flights', noindex: true });

// Dynamic SSR: the moderator's own flights, with the status filter and the
// page in the URL so refresh, back and shared links work.
const STATUSES: FlightStatus[] = ['Scheduled', 'Cancelled', 'Departed'];
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const buttonLink =
  'inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700';

const columns: Column<FlightView>[] = [
  { header: 'Flight', cell: (f) => <strong>{f.flightNumber}</strong> },
  {
    header: 'Route',
    cell: (f) => `${f.departure.airport.iataCode} to ${f.arrival.airport.iataCode}`,
  },
  {
    header: 'Departs (local)',
    cell: (f) => formatAirportTime(f.departure.utc, f.departure.airport.timeZone),
  },
  { header: 'Status', cell: (f) => <FlightStatusBadge status={f.status} /> },
  {
    header: 'Seats left',
    cell: (f) =>
      f.cabins.length === 0 ? (
        <Badge tone="warning">No cabins</Badge>
      ) : (
        f.cabins.reduce((sum, c) => sum + c.seatsRemaining, 0)
      ),
    className: 'text-right',
  },
  {
    header: '',
    cell: (f) => (
      <Link href={`/airline/flights/${f.id}`} className="text-brand-700 hover:underline">
        Manage
      </Link>
    ),
    className: 'text-right',
  },
];

export default async function AirlineFlightsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status = STATUSES.find((s) => s === first(params.status));
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const viewer = await requireRole(['airline_moderator'], '/airline/flights');
  const airlineId = viewer.status === 'ok' ? viewer.user.providerId : undefined;
  const loaded = airlineId
    ? await loadForPage(() => listAirlineFlights(airlineId, { page, ...(status ? { status } : {}) }))
    : ({ ok: false, reason: viewer.status === 'expired' ? 'session' : 'forbidden' } as const);

  const href = (s: FlightStatus | undefined, p = 1) => {
    const query = new URLSearchParams({ page: String(p) });
    if (s) query.set('status', s);
    return `/airline/flights?${query.toString()}`;
  };

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-ink">My flights</h1>
        <Link href="/airline/flights/new" className={buttonLink}>
          New flight
        </Link>
      </div>
      <nav aria-label="Filter by status" className="flex gap-4 text-sm">
        {[undefined, ...STATUSES].map((s) => (
          <Link
            key={s ?? 'all'}
            href={href(s)}
            aria-current={s === status ? 'page' : undefined}
            className={s === status ? 'font-medium text-ink' : 'text-brand-700 hover:underline'}
          >
            {s ?? 'All'}
          </Link>
        ))}
      </nav>
      {!loaded.ok ? (
        <AirlineLoadFailed reason={loaded.reason} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={loaded.data.items}
            keyFor={(f) => f.id}
            empty={
              <EmptyState
                title="No flights here"
                message={status ? `You have no ${status.toLowerCase()} flights.` : 'Create your first flight to start selling seats.'}
                action={
                  <Link href="/airline/flights/new" className={buttonLink}>
                    New flight
                  </Link>
                }
              />
            }
          />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={(p) => href(status, p)}
          />
        </>
      )}
    </main>
  );
}
