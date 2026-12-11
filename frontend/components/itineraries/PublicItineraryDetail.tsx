import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate, formatMoney } from '@/lib/format';
import type {
  BudgetCategoryKey,
  PublicBudget,
  PublicItineraryView,
} from '@/lib/types/public-itineraries';

const CATEGORIES: { key: BudgetCategoryKey; label: string }[] = [
  { key: 'food', label: 'Food' },
  { key: 'accommodation', label: 'Accommodation' },
  { key: 'in_city_transport', label: 'In-city transport' },
  { key: 'activities', label: 'Activities' },
  { key: 'intercity_transport', label: 'Intercity transport' },
];

/** Read-only days, city groups and activities of a public itinerary (ITN-21). */
export function ItineraryDays({ itinerary }: { itinerary: PublicItineraryView }) {
  if (itinerary.days.length === 0) {
    return <EmptyState title="No days planned yet" />;
  }
  return (
    <ol className="flex flex-col gap-4">
      {itinerary.groups.map((group) => {
        const days = itinerary.days.filter((d) => group.dayIds.includes(d.id));
        return (
          <li key={`${group.city}-${group.startDay}`} className="rounded-lg border border-border bg-surface p-4">
            <h3 className="font-semibold text-ink">
              {group.city}{' '}
              <span className="text-sm font-normal text-ink-muted">
                · {group.dayCount} {group.dayCount === 1 ? 'day' : 'days'} ·{' '}
                {formatDate(group.startDate)}
                {group.dayCount > 1 && ` to ${formatDate(group.endDate)}`}
                {group.subtotal &&
                  ` · ${formatMoney(group.subtotal.amount, group.subtotal.currency)}`}
              </span>
            </h3>
            <ol className="mt-3 flex flex-col gap-3">
              {days.map((day) => (
                <li key={day.id} className="border-t border-border pt-3">
                  <p className="text-sm font-medium text-ink">
                    Day {day.number} · {formatDate(day.date)}
                  </p>
                  {day.notes && (
                    <p className="mt-1 whitespace-pre-line text-sm text-ink-muted">{day.notes}</p>
                  )}
                  {day.activities.length === 0 ? (
                    <p className="mt-1 text-sm text-ink-muted">No activities.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-2">
                      {day.activities.map((a) => (
                        <li key={a.id} className="text-sm text-ink">
                          <span className="font-medium">
                            {a.time && `${a.time} · `}
                            {a.name}
                          </span>
                          {a.cost !== undefined && (
                            <span className="text-ink-muted">
                              {' '}
                              · {formatMoney(a.cost, a.currency ?? 'USD')}
                            </span>
                          )}
                          {a.description && (
                            <p className="whitespace-pre-line text-ink-muted">{a.description}</p>
                          )}
                          {a.images.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-2">
                              {a.images.map((img, i) => (
                                <li key={img.id}>
                                  {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted upload (GEN-08) */}
                                  <img
                                    src={img.url}
                                    alt={`${a.name}, image ${i + 1}`}
                                    loading="lazy"
                                    className="h-24 w-32 rounded-md border border-border object-cover"
                                  />
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ol>
  );
}

/** Budget by category and by day, read-only (ITN-14, ITN-18). */
export function ItineraryBudget({ budget }: { budget: PublicBudget | null }) {
  if (!budget) {
    return (
      <p className="text-sm text-ink-muted">
        The budget is not available right now (exchange rates could not be loaded).
      </p>
    );
  }
  if (budget.totals.total === 0) {
    return <p className="text-sm text-ink-muted">No budget entered for this itinerary.</p>;
  }
  return (
    <div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CATEGORIES.map((c) => (
          <div key={c.key} className="rounded-md border border-border bg-surface p-3">
            <dt className="text-xs text-ink-muted">{c.label}</dt>
            <dd className="font-medium text-ink">{formatMoney(budget.totals[c.key], budget.currency)}</dd>
          </div>
        ))}
        <div className="rounded-md border border-brand-200 bg-brand-50 p-3">
          <dt className="text-xs text-ink-muted">Total</dt>
          <dd className="font-semibold text-ink">{formatMoney(budget.totals.total, budget.currency)}</dd>
        </div>
      </dl>
      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-sm">
          <caption className="sr-only">Budget by day</caption>
          <thead className="bg-surface-muted text-left text-ink-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Day</th>
              <th className="px-3 py-2 font-medium">City</th>
              <th className="px-3 py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {budget.byDay.map((day) => (
              <tr key={day.dayId} className="border-t border-border">
                <td className="px-3 py-2">
                  Day {day.number} · {formatDate(day.date)}
                </td>
                <td className="px-3 py-2">{day.city}</td>
                <td className="px-3 py-2 text-right">{formatMoney(day.total, budget.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        Shown in {budget.currency}
        {budget.rateDate && `, exchange rates of ${formatDate(budget.rateDate)}`}
        {budget.ratesStale && ' (latest saved rates; the rate service was unavailable)'}.
      </p>
    </div>
  );
}

