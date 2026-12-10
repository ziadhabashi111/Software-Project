import { Badge } from '@/components/ui/Badge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { formatDate, formatMoney } from '@/lib/format';
import {
  SUMMARY_CATEGORIES,
  type BudgetSummary,
  type DayBreakdown,
} from '@/lib/types/budget';

/**
 * The converted budget: totals by category and by day (ITN-14), the currency
 * they are shown in and the date of the exchange rates used (ITN-18). Booking
 * prices are not part of it and are never converted.
 */
export function BudgetSummaryView({
  summary,
  cityName,
}: {
  summary: BudgetSummary;
  cityName: (cityId: string) => string;
}) {
  const money = (amount: number) => formatMoney(amount, summary.currency);

  const columns: Column<DayBreakdown>[] = [
    {
      header: 'Day',
      cell: (day) => (
        <span>
          Day {day.number}
          <span className="block text-xs text-ink-muted">
            {formatDate(day.date)} · {cityName(day.city)}
          </span>
        </span>
      ),
    },
    ...SUMMARY_CATEGORIES.map(
      ({ value, label }): Column<DayBreakdown> => ({
        header: label,
        cell: (day) => money(day[value]),
        className: 'text-right',
      }),
    ),
    {
      header: 'Total',
      cell: (day) => <strong>{money(day.total)}</strong>,
      className: 'text-right',
    },
  ];

  return (
    <div>
      <p className="mb-3 text-sm text-ink-muted">
        All amounts in {summary.currency}.{' '}
        {summary.rateDate ? (
          <>Exchange rates from {formatDate(summary.rateDate)}.</>
        ) : (
          <>No conversion was needed.</>
        )}{' '}
        {summary.ratesStale && (
          <Badge tone="warning">Latest rates unavailable, showing saved ones</Badge>
        )}
      </p>

      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {SUMMARY_CATEGORIES.map(({ value, label }) => (
          <div
            key={value}
            className="rounded-lg border border-border bg-surface p-3"
          >
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="mt-1 font-medium text-ink">
              {money(summary.totals[value])}
            </dd>
          </div>
        ))}
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-3">
          <dt className="text-xs text-ink-muted">Total budget</dt>
          <dd className="mt-1 font-semibold text-ink">
            {money(summary.totals.total)}
          </dd>
        </div>
      </dl>

      <DataTable
        columns={columns}
        rows={summary.byDay}
        keyFor={(day) => day.dayId}
        empty={<p className="text-sm text-ink-muted">This itinerary has no days yet.</p>}
      />
    </div>
  );
}
