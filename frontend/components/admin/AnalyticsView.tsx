import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatMoney } from '@/lib/format';
import type {
  AnalyticsReport,
  ProviderAnalytics,
} from '@/lib/types/analytics';

const NUMBER = 'text-right tabular-nums';

/** One summary box: a label and a big number. */
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="m-0 mt-1 text-2xl font-semibold tabular-nums text-ink">
        {value}
      </dd>
    </div>
  );
}

/** BON-01: the totals for the period and one row per airline or hotel. */
export function AnalyticsView({ report }: { report: AnalyticsReport }) {
  const money = (amount: number) => formatMoney(amount, report.currency);

  const columns: Column<ProviderAnalytics>[] = [
    { header: 'Provider', cell: (row) => row.providerName },
    {
      header: 'Type',
      cell: (row) => (row.providerType === 'airline' ? 'Airline' : 'Hotel'),
    },
    {
      header: 'Bookings',
      className: NUMBER,
      cell: (row) => String(row.confirmedBookings),
    },
    {
      header: 'Cancelled',
      className: NUMBER,
      cell: (row) => String(row.cancelledBookings),
    },
    {
      header: 'Paid',
      className: NUMBER,
      cell: (row) => money(row.grossRevenue),
    },
    {
      header: 'Refunded',
      className: NUMBER,
      cell: (row) => money(row.refunded),
    },
    {
      header: 'Revenue',
      className: `${NUMBER} font-medium`,
      cell: (row) => money(row.netRevenue),
    },
  ];

  return (
    <>
      <dl className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          label="Bookings"
          value={String(report.totals.confirmedBookings)}
        />
        <Stat
          label="Cancelled after payment"
          value={String(report.totals.cancelledBookings)}
        />
        <Stat label="Revenue" value={money(report.totals.netRevenue)} />
      </dl>
      <p className="mb-2 text-sm text-ink-muted">
        Revenue is what travellers paid minus what was refunded.
      </p>
      <DataTable
        columns={columns}
        rows={report.providers}
        keyFor={(row) => `${row.providerType}-${row.providerId}`}
        empty={
          <EmptyState
            title="No bookings in this period"
            message="Try a wider period."
          />
        }
      />
    </>
  );
}