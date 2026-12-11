import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { bookingStatusBadge } from '@/lib/format';
import type { Paginated } from '@/lib/types/common';
import type { BookingGroup, FlightBooking } from '@/lib/types/flight-bookings';
import { linkClassName } from './BookingParts';
import { airportTime } from './format';

const GROUPS: { key: BookingGroup; label: string; empty: string }[] = [
  {
    key: 'upcoming',
    label: 'Upcoming',
    empty: 'You have no upcoming flights.',
  },
  { key: 'past', label: 'Past', empty: 'You have no past flights yet.' },
  {
    key: 'cancelled',
    label: 'Cancelled',
    empty: 'You have no cancelled bookings.',
  },
];

export const bookingsHref = (group: BookingGroup, page = 1) =>
  `/flights/bookings?group=${group}${page > 1 ? `&page=${page}` : ''}`;

const COLUMNS: Column<FlightBooking>[] = [
  {
    header: 'Reference',
    cell: (b) => b.reference ?? 'Not issued yet',
    className: 'whitespace-nowrap',
  },
  {
    header: 'Flight',
    cell: (b) =>
      b.segments.map((s) => (
        <div key={s.flightId} className="whitespace-nowrap">
          {s.airline.name} {s.flightNumber}, {s.departure.airport.iataCode} to{' '}
          {s.arrival.airport.iataCode}
        </div>
      )),
  },
  {
    header: 'Departs (airport time)',
    cell: (b) =>
      b.segments.map((s) => (
        <div key={s.flightId} className="whitespace-nowrap">
          {airportTime(s.departure)}
        </div>
      )),
  },
  { header: 'Passengers', cell: (b) => String(b.passengers.length) },
  {
    header: 'Cabin',
    cell: (b) => [...new Set(b.segments.map((s) => s.cabinClass))].join(', '),
  },
  {
    header: 'Status',
    cell: (b) => {
      const { label, tone } = bookingStatusBadge(b.status);
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
  {
    header: 'Details',
    cell: (b) => (
      <Link
        href={`/flights/bookings/${b.id}`}
        className={linkClassName}
        aria-label={`View booking ${b.reference ?? ''}`}
      >
        View
      </Link>
    ),
  },
];

/** The Upcoming / Past / Cancelled switch. Links, so the group lives in the URL. */
export function BookingGroupTabs({ group }: { group: BookingGroup }) {
  return (
    <nav aria-label="Booking groups" className="mt-4 border-b border-border">
      <ul className="m-0 flex list-none gap-1 p-0">
        {GROUPS.map((g) => (
          <li key={g.key}>
            <Link
              href={bookingsHref(g.key)}
              aria-current={g.key === group ? 'page' : undefined}
              className={cn(
                'inline-block border-b-2 px-3 py-2 text-sm font-medium',
                g.key === group
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {g.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** FLT-25: one group of my flight bookings, paginated by the server (GEN-05). */
export function BookingsList({
  group,
  data,
}: {
  group: BookingGroup;
  data: Paginated<FlightBooking>;
}) {
  const current = GROUPS.find((g) => g.key === group) ?? GROUPS[0];
  const beyondLastPage = data.page > 1;

  return (
    <div className="mt-4">
      <DataTable
        columns={COLUMNS}
        rows={data.items}
        keyFor={(b) => b.id}
        empty={
          <EmptyState
            title={
              beyondLastPage
                ? 'There are no bookings on this page.'
                : current.empty
            }
            action={
              beyondLastPage ? (
                <Link href={bookingsHref(group)} className={linkClassName}>
                  Back to the first page
                </Link>
              ) : (
                <Link href="/flights" className={linkClassName}>
                  Search flights
                </Link>
              )
            }
          />
        }
      />
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={(page) => bookingsHref(group, page)}
      />
    </div>
  );
}
