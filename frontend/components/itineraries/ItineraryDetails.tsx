'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { updateItinerary } from '@/lib/api/itineraries';
import { revalidatePublic } from '@/lib/revalidate';
import type {
  CountryOption,
  ItineraryView,
  Visibility,
} from '@/lib/types/itineraries';
import { CountryChecklist } from './pickers';

/** The itinerary's own fields (ITN-03) and its visibility toggle (ITN-20). */
export function ItineraryDetails({
  view,
  countries,
  applyView,
}: {
  view: ItineraryView;
  countries: CountryOption[];
  applyView: (view: ItineraryView) => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(view.title);
  const [picked, setPicked] = useState<string[]>(view.countries);
  const [startDate, setStartDate] = useState(view.startDate);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [visBusy, setVisBusy] = useState(false);

  const dirty =
    title !== view.title ||
    startDate !== view.startDate ||
    picked.slice().sort().join() !== view.countries.slice().sort().join();

  async function save() {
    setErrors({});
    setFormError(null);
    const local: Record<string, string> = {};
    if (!title.trim()) local.title = 'Give the itinerary a title.';
    if (picked.length === 0) local.countries = 'Choose at least one country.';
    if (!startDate) local.startDate = 'Choose a start date.';
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }
    setBusy(true);
    try {
      const updated = await updateItinerary(view.id, {
        title: title.trim(),
        countries: picked,
        startDate,
      });
      applyView(updated);
      // A public itinerary's ISR pages must not keep the old details.
      if (updated.visibility === 'public') {
        void revalidatePublic('itinerary', updated.id);
      }
      toast.show('Itinerary updated.', 'success');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fields: Record<string, string> = {};
        for (const item of error.fieldErrors) {
          if (item.messages[0]) fields[item.field] = item.messages[0];
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setFormError(error.message);
      } else {
        setFormError('Could not reach the server. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function setVisibility(visibility: Visibility) {
    setVisBusy(true);
    setFormError(null);
    try {
      applyView(await updateItinerary(view.id, { visibility }));
      // Made private: its public page must go now, not after the ISR window.
      void revalidatePublic('itinerary', view.id);
      toast.show(
        visibility === 'public' ? 'Now public.' : 'Now private.',
        'success',
      );
    } catch (error) {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : 'Could not change visibility.',
      );
    } finally {
      setVisBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Title" htmlFor="ed-title" required error={errors.title}>
          <input
            id="ed-title"
            type="text"
            maxLength={100}
            className={fieldInputClassName}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <FormField
          label="Start date"
          htmlFor="ed-start"
          required
          hint="Day 1. Changing it moves every day's date."
          error={errors.startDate}
        >
          <input
            id="ed-start"
            type="date"
            className={fieldInputClassName}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>
      </div>
      <FormField
        label="Countries"
        htmlFor="ed-countries"
        required
        error={errors.countries}
      >
        <div id="ed-countries">
          <CountryChecklist
            all={countries}
            selected={picked}
            onChange={setPicked}
            disabled={busy}
          />
        </div>
      </FormField>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button busy={busy} disabled={!dirty} onClick={save}>
            Save details
          </Button>
          {dirty && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setTitle(view.title);
                setPicked(view.countries);
                setStartDate(view.startDate);
                setErrors({});
              }}
            >
              Reset
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-ink-muted">Visibility:</span>
          <Badge tone={view.visibility === 'public' ? 'success' : 'neutral'}>
            {view.visibility === 'public' ? 'Public' : 'Private'}
          </Badge>
          <Button
            variant="secondary"
            busy={visBusy}
            onClick={() =>
              setVisibility(view.visibility === 'public' ? 'private' : 'public')
            }
          >
            {view.visibility === 'public' ? 'Make private' : 'Make public'}
          </Button>
        </div>
      </div>
      {view.visibility === 'public' && view.isHidden && (
        <p className="mt-2 text-sm text-warning">
          A moderator has hidden this itinerary, so it is not shown publicly even
          though it is set to public.
        </p>
      )}
    </section>
  );
}
