'use client';

import { useEffect, useState } from 'react';
import { BudgetPanel, ItineraryFlightSearch } from '@/components/budget';
import { HotelSuggestions } from '@/components/hotels/HotelSuggestions';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  addDay,
  listCities,
  listCountries,
  reloadItinerary,
} from '@/lib/api/itineraries';
import { formatDate, formatMoney } from '@/lib/format';
import {
  MAX_DAYS,
  type CityOption,
  type CountryOption,
  type GroupView,
  type ItineraryView,
} from '@/lib/types/itineraries';
import { DayCard } from './DayCard';
import { DeleteItineraryButton } from './DeleteItineraryButton';
import { DownloadItineraryPdfButton } from './DownloadItineraryPdfButton';
import { LinkedBookingsPanel } from './LinkedBookingsPanel';
import { ItineraryDetails } from './ItineraryDetails';
import { CitySelect, cityName } from './pickers';

/** The whole editor for one itinerary (ITN-03, 05, 07, 08, 09, 10, 12, 20). */
export function ItineraryEditor({ initial }: { initial: ItineraryView }) {
  const toast = useToast();
  const [view, setView] = useState(initial);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [newCity, setNewCity] = useState('');
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    listCities().then(setCities, () => setCities([]));
    listCountries().then(setCountries, () => setCountries([]));
  }, []);

  const applyView = (v: ItineraryView) => setView(v);
  const atDayLimit = view.days.length >= MAX_DAYS;

  async function addNewDay() {
    if (!newCity) return;
    setAddBusy(true);
    setAddError(null);
    try {
      applyView(await addDay(view.id, { city: newCity }));
      setNewCity('');
      toast.show('Day added.', 'success');
    } catch (err) {
      setAddError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not add the day. Please try again.',
      );
    } finally {
      setAddBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">{view.title}</h1>
          <p className="text-sm text-ink-muted">
            Starts {formatDate(view.startDate)} · {view.days.length} day
            {view.days.length === 1 ? '' : 's'}
          </p>
          {view.clonedFrom && (
            <p className="text-xs text-ink-muted">
              Cloned from {view.clonedFrom.authorName}&apos;s itinerary.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DownloadItineraryPdfButton itineraryId={view.id} />
          <DeleteItineraryButton id={view.id} title={view.title} afterDelete="home" />
        </div>
      </div>

      <ItineraryDetails view={view} countries={countries} applyView={applyView} />

      <CityGroups
        groups={view.groups}
        itineraryId={view.id}
        cities={cities}
        onRefresh={async () => applyView(await reloadItinerary(view.id))}
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Days</h2>
        {view.days.length === 0 && (
          <p className="text-sm text-ink-muted">
            No days yet. Add the first one below.
          </p>
        )}
        {view.days.map((day) => (
          <DayCard
            key={day.id}
            itineraryId={view.id}
            day={day}
            totalDays={view.days.length}
            cities={cities}
            applyView={applyView}
          />
        ))}

        <div className="rounded-lg border border-dashed border-border p-4">
          {atDayLimit ? (
            <p className="text-sm text-ink-muted">
              This itinerary has the maximum of {MAX_DAYS} days.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Add a day in" htmlFor="new-day-city">
                  <CitySelect
                    id="new-day-city"
                    cities={cities}
                    value={newCity}
                    disabled={addBusy}
                    onChange={setNewCity}
                  />
                </FormField>
              </div>
              <Button busy={addBusy} disabled={!newCity} onClick={addNewDay}>
                Add day
              </Button>
              {addError && (
                <p role="alert" className="mt-2 text-sm text-danger">
                  {addError}
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <LinkedBookingsPanel itineraryId={view.id} days={view.days} />

      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">Budget</h2>
        <BudgetPanel itineraryId={view.id} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">
          Search flights for this trip
        </h2>
        <ItineraryFlightSearch itineraryId={view.id} />
      </section>
    </div>
  );
}

/** City groups (ITN-08): day ranges, budget subtotals, hotel suggestions. */
function CityGroups({
  groups,
  itineraryId,
  cities,
  onRefresh,
}: {
  groups: GroupView[];
  itineraryId: string;
  cities: CityOption[];
  onRefresh: () => Promise<void>;
}) {
  const [openGroup, setOpenGroup] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  if (groups.length === 0) return null;
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Cities</h2>
        <Button
          variant="ghost"
          busy={refreshing}
          onClick={async () => {
            setRefreshing(true);
            try {
              await onRefresh();
            } finally {
              setRefreshing(false);
            }
          }}
        >
          Refresh totals
        </Button>
      </div>
      <ul className="space-y-2">
        {groups.map((group, index) => (
          <li
            key={`${group.city}-${group.startDay}`}
            className="rounded-md border border-border p-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium text-ink">
                {cityName(cities, group.city)}
              </span>
              <span className="text-sm text-ink-muted">
                Day {group.startDay}
                {group.endDay !== group.startDay ? `–${group.endDay}` : ''} ·{' '}
                {group.dayCount} day{group.dayCount === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-sm text-ink-muted">
              Subtotal:{' '}
              {group.subtotal
                ? formatMoney(group.subtotal.amount, group.subtotal.currency)
                : '—'}
            </p>
            <button
              type="button"
              className="mt-1 text-sm text-brand-700 hover:underline"
              onClick={() =>
                setOpenGroup(openGroup === index + 1 ? null : index + 1)
              }
            >
              {openGroup === index + 1 ? 'Hide' : 'Show'} hotel suggestions
            </button>
            {openGroup === index + 1 && (
              <div className="mt-2">
                <HotelSuggestions itineraryId={itineraryId} group={index + 1} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
