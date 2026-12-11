import Link from 'next/link';
import { guestsLabel } from '@/components/hotel-bookings/Parts';
import { Badge } from '@/components/ui/Badge';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { bookingStatusBadge, formatDate, formatMoney } from '@/lib/format';
import type { Paginated } from '@/lib/types/common';
import type { ModeratorReservation } from '@/lib/types/hotels';

function StatusBadge({ status }: Pick<ModeratorReservation, 'status'>) {
  const { label, tone } = bookingStatusBadge(status);
  return <Badge tone={tone}>{label}</Badge>;
}

const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);

const COLUMNS: Column<ModeratorReservation>[] = [
  { header: 'Guest', cell: (r) => r.guest.name },
  {
    header: 'Check-in',
    cell: (r) => formatDate(r.checkIn),
    className: 'whitespace-nowrap',
  },
  {
    header: 'Check-out',
    cell: (r) => formatDate(r.checkOut),
    className: 'whitespace-nowrap',
  },
  { header: 'Nights', cell: (r) => r.nights },
  { header: 'Rooms', cell: (r) => r.rooms.map((room) => room.name).join(', ') },
  {
    header: 'Party',
    cell: (r) =>
      guestsLabel(
        sum(r.rooms.map((room) => room.adults)),
        sum(r.rooms.map((room) => room.children)),
      ),
  },
  { header: 'Total', cell: (r) => formatMoney(r.totalPrice, r.currency) },
  { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
  { header: 'Reference', cell: (r) => r.reference ?? '—' },
];

/** HTL-22: the reservations of the moderator's hotel, paged by the server. */
export function ModeratorReservationsTable({
  data,
  hrefForPage,
}: {
  data: Paginated<ModeratorReservation>;
  hrefForPage: (page: number) => string;
}) {
  return (
    <>
      <DataTable
        columns={COLUMNS}
        rows={data.items}
        keyFor={(r) => r.id}
        empty={
          data.total === 0 ? (
            <EmptyState
              title="No reservations yet"
              message="Reservations appear here as soon as a guest holds a room."
            />
          ) : (
            <EmptyState
              title="There are no reservations on this page"
              action={
                <Link
                  href={hrefForPage(1)}
                  className="text-brand-700 hover:underline"
                >
                  Back to the first page
                </Link>
              }
            />
          )
        }
      />
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={hrefForPage}
      />
    </>
  );
}
