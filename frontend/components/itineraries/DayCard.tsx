'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  deleteDay,
  moveDay,
  reloadItinerary,
  updateDay,
} from '@/lib/api/itineraries';
import { formatDate } from '@/lib/format';
import type {
  CityOption,
  DayView,
  ItineraryView,
} from '@/lib/types/itineraries';
import { ActivityList } from './ActivityList';
import { CitySelect } from './pickers';

/** One day: its date, city, notes, reorder and delete, plus its activities. */
export function DayCard({
  itineraryId,
  day,
  totalDays,
  cities,
  applyView,
}: {
  itineraryId: string;
  day: DayView;
  totalDays: number;
  cities: CityOption[];
  applyView: (view: ItineraryView) => void;
}) {
  const toast = useToast();
  const [notes, setNotes] = useState(day.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const notesDirty = notes !== (day.notes ?? '');
  const reload = async () => applyView(await reloadItinerary(itineraryId));

  async function run(action: () => Promise<ItineraryView>, label?: string) {
    setBusy(true);
    setError(null);
    try {
      applyView(await action());
      if (label) toast.show(label, 'success');
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not save. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-surface-muted p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-ink">
          Day {day.number}
          <span className="ml-2 text-sm font-normal text-ink-muted">
            {formatDate(day.date)}
          </span>
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy || day.number === 1}
            className="rounded border border-border px-2 py-0.5 text-sm text-ink-muted disabled:opacity-40"
            aria-label="Move day up"
            onClick={() => run(() => moveDay(itineraryId, day.id, day.number - 1))}
          >
            ↑
          </button>
          <button
            type="button"
            disabled={busy || day.number === totalDays}
            className="rounded border border-border px-2 py-0.5 text-sm text-ink-muted disabled:opacity-40"
            aria-label="Move day down"
            onClick={() => run(() => moveDay(itineraryId, day.id, day.number + 1))}
          >
            ↓
          </button>
          <button
            type="button"
            disabled={busy}
            className="text-sm text-danger hover:underline"
            onClick={() => setConfirming(true)}
          >
            Delete day
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="City" htmlFor={`city-${day.id}`} required>
          <CitySelect
            id={`city-${day.id}`}
            cities={cities}
            value={day.city}
            disabled={busy}
            onChange={(city) => {
              if (city && city !== day.city) {
                run(() => updateDay(itineraryId, day.id, { city }));
              }
            }}
          />
        </FormField>
      </div>

      <FormField label="Notes" htmlFor={`notes-${day.id}`}>
        <textarea
          id={`notes-${day.id}`}
          rows={2}
          maxLength={2000}
          className={fieldInputClassName}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>
      {notesDirty && (
        <div className="mb-2 flex gap-2">
          <Button
            busy={busy}
            onClick={() =>
              run(
                () =>
                  updateDay(itineraryId, day.id, {
                    notes: notes.trim() ? notes : null,
                  }),
                'Notes saved.',
              )
            }
          >
            Save notes
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => setNotes(day.notes ?? '')}
          >
            Reset
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <ActivityList
        itineraryId={itineraryId}
        dayId={day.id}
        activities={day.activities}
        reload={reload}
      />

      <ConfirmDialog
        open={confirming}
        title={`Delete day ${day.number}?`}
        confirmLabel="Yes, delete"
        busy={busy}
        onConfirm={async () => {
          await run(() => deleteDay(itineraryId, day.id), 'Day deleted.');
          setConfirming(false);
        }}
        onCancel={() => {
          if (!busy) setConfirming(false);
        }}
      >
        <p>
          This removes day {day.number} and its activities. The later days shift
          up by one.
        </p>
      </ConfirmDialog>
    </section>
  );
}
