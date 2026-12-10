'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { fieldInputClassName } from '@/components/ui/FormField';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  deleteBudgetEntry,
  deleteTransportCost,
  getBudgetSummary,
  getItineraryDays,
  listBudget,
  listCities,
  listCurrencyCodes,
} from '@/lib/api/budget';
import { formatMoney } from '@/lib/format';
import {
  BUDGET_CATEGORIES,
  TRANSPORT_MODES,
  type BudgetEntry,
  type BudgetList,
  type BudgetSummary,
  type CityOption,
  type ItineraryDayRef,
  type TransportCost,
} from '@/lib/types/budget';
import { BudgetEntryForm } from './BudgetEntryForm';
import { BudgetSummaryView } from './BudgetSummaryView';
import { errorMessage } from './field-errors';
import { TransportCostForm } from './TransportCostForm';

type Core =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; days: ItineraryDayRef[]; list: BudgetList };

type SummaryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; summary: BudgetSummary };

type FormState =
  | null
  | { kind: 'entry'; initial?: BudgetEntry }
  | { kind: 'transport'; initial?: TransportCost };

type Row =
  | { kind: 'entry'; entry: BudgetEntry }
  | { kind: 'transport'; cost: TransportCost };

/** Why the converted totals could not be shown (ITN-18). Branches on the error code. */
function summaryProblem(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'RATES_UNAVAILABLE') {
      return 'Exchange rates are not available right now and none are saved yet. Your entries are safe; try again later.';
    }
    if (error.code === 'RATE_UNAVAILABLE') {
      return `${error.message}. Remove that entry or pick another currency.`;
    }
  }
  return errorMessage(error);
}

/**
 * The budget of one itinerary (ITN-14, ITN-16, ITN-18): add, edit and delete
 * entries and transport costs, and see the totals by category and by day in
 * one currency, with the date of the exchange rates. Habashi mounts it in the
 * itinerary editor. It is a client component because everything here reacts to
 * the user; the data is fetched after mount through `api()`. The backend lets
 * only the itinerary's owner in.
 */
export function BudgetPanel({ itineraryId }: { itineraryId: string }) {
  const toast = useToast();
  const [core, setCore] = useState<Core>({ status: 'loading' });
  const [summary, setSummary] = useState<SummaryState>({ status: 'loading' });
  const [currency, setCurrency] = useState('');
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const loadCore = useCallback(async () => {
    try {
      const [days, list] = await Promise.all([
        getItineraryDays(itineraryId),
        listBudget(itineraryId, page),
      ]);
      setCore({ status: 'ready', days, list });
    } catch (error) {
      setCore({ status: 'error', message: errorMessage(error) });
    }
  }, [itineraryId, page]);

  const loadSummary = useCallback(async () => {
    try {
      setSummary({
        status: 'ready',
        summary: await getBudgetSummary(itineraryId, currency || undefined),
      });
    } catch (error) {
      setSummary({ status: 'error', message: summaryProblem(error) });
    }
  }, [itineraryId, currency]);

  useEffect(() => {
    void loadCore();
  }, [loadCore]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // Reference lists for the selectors. A failure only makes the selectors
  // shorter; the rest of the panel still works.
  useEffect(() => {
    void listCurrencyCodes().then(setCurrencies, () => setCurrencies([]));
    void listCities().then(setCities, () => setCities([]));
  }, []);

  const cityName = useCallback(
    (cityId: string) =>
      cities.find((city) => city.cityId === cityId)?.name ?? cityId,
    [cities],
  );

  const refresh = useCallback(() => {
    void loadCore();
    void loadSummary();
  }, [loadCore, loadSummary]);

  const rows: Row[] = useMemo(() => {
    if (core.status !== 'ready') return [];
    return [
      ...core.list.entries.items.map((entry): Row => ({ kind: 'entry', entry })),
      ...core.list.transportCosts.items.map(
        (cost): Row => ({ kind: 'transport', cost }),
      ),
    ];
  }, [core]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      if (toDelete.kind === 'entry') await deleteBudgetEntry(toDelete.entry.id);
      else await deleteTransportCost(toDelete.cost.id);
      toast.show('Deleted.', 'success');
      setToDelete(null);
      refresh();
    } catch (error) {
      toast.show(errorMessage(error), 'danger');
    } finally {
      setDeleting(false);
    }
  }

  if (core.status === 'loading') return <Loading label="Loading the budget…" />;
  if (core.status === 'error') {
    return (
      <ErrorState
        title="The budget could not be loaded"
        message={core.message}
        onRetry={() => {
          setCore({ status: 'loading' });
          refresh();
        }}
      />
    );
  }

  const { days, list } = core;
  // Both lists share the page number; show as many pages as the longer one has.
  const lastPage = Math.max(
    1,
    Math.ceil(list.entries.total / list.entries.limit),
    Math.ceil(list.transportCosts.total / list.transportCosts.limit),
  );
  const defaultCurrency =
    summary.status === 'ready' ? summary.summary.currency : 'USD';
  const dayLabel = (dayId: string) => {
    const day = days.find((d) => d.id === dayId);
    return day ? `Day ${day.number}` : '—';
  };

  const columns: Column<Row>[] = [
    {
      header: 'Day',
      cell: (row) => dayLabel(row.kind === 'entry' ? row.entry.dayId : row.cost.dayId),
    },
    {
      header: 'What',
      cell: (row) =>
        row.kind === 'entry'
          ? `${BUDGET_CATEGORIES.find((c) => c.value === row.entry.category)?.label ?? row.entry.category}${row.entry.note ? ` · ${row.entry.note}` : ''}`
          : `${TRANSPORT_MODES.find((m) => m.value === row.cost.mode)?.label ?? row.cost.mode}: ${cityName(row.cost.fromCity)} to ${cityName(row.cost.toCity)}`,
    },
    {
      header: 'Amount',
      cell: (row) =>
        row.kind === 'entry'
          ? formatMoney(row.entry.amount, row.entry.currency)
          : formatMoney(row.cost.amount, row.cost.currency),
      className: 'text-right',
    },
    {
      header: 'Actions',
      cell: (row) => (
        <span className="flex justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() =>
              setForm(
                row.kind === 'entry'
                  ? { kind: 'entry', initial: row.entry }
                  : { kind: 'transport', initial: row.cost },
              )
            }
          >
            Edit
          </Button>
          <Button variant="ghost" onClick={() => setToDelete(row)}>
            Delete
          </Button>
        </span>
      ),
      className: 'text-right',
    },
  ];

  const closeAndRefresh = () => {
    setForm(null);
    refresh();
  };

  return (
    <section aria-labelledby="budget-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="budget-heading" className="text-xl font-semibold text-ink">
          Budget
        </h2>
        <div>
          <label htmlFor="budget-currency" className="mb-1 block text-sm font-medium text-ink">
            Show totals in
          </label>
          <select
            id="budget-currency"
            className={fieldInputClassName}
            value={currency}
            onChange={(e) => {
              setSummary({ status: 'loading' });
              setCurrency(e.target.value);
            }}
          >
            <option value="">My preferred currency</option>
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {summary.status === 'loading' && <Loading label="Calculating totals…" />}
      {summary.status === 'error' && (
        <ErrorState
          title="The totals could not be calculated"
          message={summary.message}
          onRetry={() => {
            setSummary({ status: 'loading' });
            void loadSummary();
          }}
        />
      )}
      {summary.status === 'ready' && (
        <BudgetSummaryView summary={summary.summary} cityName={cityName} />
      )}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium text-ink">Entries</h3>
          {days.length > 0 && (
            <span className="flex gap-2">
              <Button variant="secondary" onClick={() => setForm({ kind: 'entry' })}>
                Add entry
              </Button>
              <Button variant="secondary" onClick={() => setForm({ kind: 'transport' })}>
                Add transport
              </Button>
            </span>
          )}
        </div>

        {form?.kind === 'entry' && (
          <div className="mb-4">
            <BudgetEntryForm
              itineraryId={itineraryId}
              days={days}
              cityName={cityName}
              currencies={currencies}
              defaultCurrency={defaultCurrency}
              initial={form.initial}
              onSaved={closeAndRefresh}
              onCancel={() => setForm(null)}
            />
          </div>
        )}
        {form?.kind === 'transport' && (
          <div className="mb-4">
            <TransportCostForm
              itineraryId={itineraryId}
              days={days}
              cities={cities}
              cityName={cityName}
              currencies={currencies}
              defaultCurrency={defaultCurrency}
              initial={form.initial}
              onSaved={closeAndRefresh}
              onCancel={() => setForm(null)}
            />
          </div>
        )}

        {days.length === 0 ? (
          <EmptyState
            title="Add a day first"
            message="Budget entries belong to a day of the itinerary."
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            keyFor={(row) => (row.kind === 'entry' ? row.entry.id : row.cost.id)}
            empty={
              <EmptyState
                title="No budget entries yet"
                message="Add what you expect to spend on food, accommodation, transport and activities."
              />
            }
          />
        )}
        {lastPage > 1 && (
          <nav
            aria-label="Budget entries pages"
            className="mt-3 flex items-center justify-between text-sm"
          >
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-ink-muted">
              Page {page} of {lastPage}
            </span>
            <Button
              variant="secondary"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </nav>
        )}
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this entry?"
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      >
        It is removed from the budget and the totals are recalculated. This
        cannot be undone.
      </ConfirmDialog>
    </section>
  );
}
