import { Badge } from '@/components/ui/Badge';
import { type Column, DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { bookingStatusBadge, formatDate, formatMoney } from '@/lib/format';
import type { AdminBookingRow } from '@/lib/types/admin-bookings';

const COLUMNS: Column<AdminBookingRow>[] = [
  {
    header: 'Reference',
    cell: (r) => (
      <span className="whitespace-nowrap font-medium text-ink">
        {/* Unpaid holds have no reference yet (FLT-23, HTL-17). */}
        {r.reference || (
          <span className="font-normal text-ink-muted">Not issued yet</span>
        )}
        <span className="block text-xs font-normal text-ink-muted">
          {r.type === 'flight' ? 'Flight' : 'Hotel'}
        </span>
      </span>
    ),
  },
  {
    header: 'User',
    cell: (r) => (
      <span>
        {r.user.name ?? r.user.email ?? r.user.id}
        {r.user.name && r.user.email && (
          <span className="block text-xs text-ink-muted">{r.user.email}</span>
        )}
      </span>
    ),
  },
  { header: 'Provider', cell: (r) => r.provider.name || '—' },
  {
    header: 'Dates',
    cell: (r) => (
      <span className="whitespace-nowrap">
        {formatDate(r.startDate)}
        {r.endDate && (
          <span className="block text-xs text-ink-muted">
            to {formatDate(r.endDate)}
          </span>
        )}
      </span>
    ),
  },
  {
    header: 'Amount',
    cell: (r) => formatMoney(r.amount, r.currency),
    className: 'whitespace-nowrap text-right',
  },
  {
    header: 'Status',
    cell: (r) => {
      const badge = bookingStatusBadge(r.status);
      return <Badge tone={badge.tone}>{badge.label}</Badge>;
    },
  },
  {
    header: 'Booked',
    cell: (r) => (
      <span className="whitespace-nowrap">{formatDate(r.createdAt)}</span>
    ),
  },
];

/**
 * ACC-17: every flight and hotel booking, newest first. Read-only: an admin
 * sees all bookings here but changes none of them.
 */
export function BookingsTable({
  rows,
  filtered,
}: {
  rows: AdminBookingRow[];
  filtered: boolean;
}) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      keyFor={(r) => `${r.type}-${r.id}`}
      empty={
        <EmptyState
          title="No bookings"
          message={
            filtered
              ? 'No bookings match these filters.'
              : 'Nobody has booked a flight or a hotel yet.'
          }
        />
      }
    />
  );
}
