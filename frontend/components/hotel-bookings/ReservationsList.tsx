import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { bookingStatusBadge, formatDate, formatMoney } from '@/lib/format';
import type { Paginated } from '@/lib/types/common';
import type {
  HotelReservation,
  ReservationGroup,
} from '@/lib/types/hotel-bookings';
import { guestsLabel, linkClassName, roomLabel } from './Parts';

const GROUPS: { key: ReservationGroup; label: string; empty: string }[] = [
  {
    key: 'upcoming',
    label: 'Upcoming',
    empty: 'You have no upcoming hotel stays.',
  },
  { key: 'past', label: 'Past', empty: 'You have no past stays yet.' },
  {
    key: 'cancelled',
    label: 'Cancelled',
    empty: 'You have no cancelled hotel bookings.',
  },
];

export const reservationsHref = (group: ReservationGroup, page = 1) =>
  `/hotels/bookings?group=${group}${page > 1 ? `&page=${page}` : ''}`;

const COLUMNS: Column<HotelReservation>[] = [
  {
    header: 'Reference',
    cell: (r) => r.reference ?? 'Not issued yet',
    className: 'whitespace-nowrap',
  },
  { header: 'Hotel', cell: (r) => r.hotel.name },
  {
    header: 'Rooms',
    cell: (r) => r.rooms.map((room, i) => <div key={i}>{roomLabel(room)}</div>),
  },
  {
    header: 'Dates',
    cell: (r) => `${formatDate(r.checkIn)} to ${formatDate(r.checkOut)}`,
    className: 'whitespace-nowrap',
  },
  {
    header: 'Guests',
    cell: (r) => guestsLabel(r.guests.adults, r.guests.children),
  },
  {
    header: 'Total',
    cell: (r) => formatMoney(r.totalPrice, r.currency),
    className: 'whitespace-nowrap',
  },
  {
    header: 'Status',
    cell: (r) => {
      const { label, tone } = bookingStatusBadge(r.status);
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
  {
    header: 'Details',
    cell: (r) => (
      <Link
        href={`/hotels/bookings/${r.id}`}
        className={linkClassName}
        aria-label={`View booking ${r.reference ?? r.hotel.name}`}
      >
        View
      </Link>
    ),
  },
];

/** The Upcoming / Past / Cancelled switch. Links, so the group lives in the URL. */
export function ReservationGroupTabs({ group }: { group: ReservationGroup }) {
  return (
    <nav aria-label="Booking groups" className="mt-4 border-b border-border">
      <ul className="m-0 flex list-none gap-1 p-0">
        {GROUPS.map((g) => (
          <li key={g.key}>
            <Link
              href={reservationsHref(g.key)}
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

/** HTL-20: one group of my hotel bookings, paginated by the server (GEN-05). */
export function ReservationsList({
  group,
  data,
}: {
  group: ReservationGroup;
  data: Paginated<HotelReservation>;
}) {
  const current = GROUPS.find((g) => g.key === group) ?? GROUPS[0];
  const beyondLastPage = data.page > 1;

  return (
    <div className="mt-4">
      <DataTable
        columns={COLUMNS}
        rows={data.items}
        keyFor={(r) => r.id}
        empty={
          <EmptyState
            title={
              beyondLastPage
                ? 'There are no bookings on this page.'
                : current.empty
            }
            action={
              beyondLastPage ? (
                <Link href={reservationsHref(group)} className={linkClassName}>
                  Back to the first page
                </Link>
              ) : (
                <Link href="/hotels" className={linkClassName}>
                  Search hotels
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
        hrefForPage={(page) => reservationsHref(group, page)}
      />
    </div>
  );
}
