'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { ApiRequestError } from '@/lib/api';
import { createItinerary, listCountries } from '@/lib/api/itineraries';
import type { CountryOption } from '@/lib/types/itineraries';
import { CountryChecklist } from './pickers';

/** ITN-01: create an itinerary, then open its editor. */
export function NewItineraryDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && countries.length === 0) {
      listCountries().then(setCountries, () => setCountries([]));
    }
  }, [open, countries.length]);

  function reset() {
    setTitle('');
    setPicked([]);
    setStartDate('');
    setErrors({});
    setFormError(null);
  }

  async function submit() {
    setBusy(true);
    setErrors({});
    setFormError(null);
    // Mirror the backend's required fields so the user gets an inline hint.
    const local: Record<string, string> = {};
    if (!title.trim()) local.title = 'Give the itinerary a title.';
    if (picked.length === 0) local.countries = 'Choose at least one country.';
    if (!startDate) local.startDate = 'Choose a start date.';
    if (Object.keys(local).length > 0) {
      setErrors(local);
      setBusy(false);
      return;
    }
    try {
      const created = await createItinerary({
        title: title.trim(),
        countries: picked,
        startDate,
      });
      router.push(`/itineraries/mine/${created.id}`);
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
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        New itinerary
      </Button>
      <ConfirmDialog
        open={open}
        title="New itinerary"
        confirmLabel="Create"
        confirmVariant="primary"
        busy={busy}
        onConfirm={submit}
        onCancel={() => {
          if (!busy) setOpen(false);
        }}
      >
        <div className="space-y-3 text-left">
          <FormField label="Title" htmlFor="it-title" required error={errors.title}>
            <input
              id="it-title"
              type="text"
              maxLength={100}
              className={fieldInputClassName}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>
          <FormField
            label="Countries"
            htmlFor="it-countries"
            required
            hint="Pick every country the trip covers."
            error={errors.countries}
          >
            <div id="it-countries">
              <CountryChecklist
                all={countries}
                selected={picked}
                onChange={setPicked}
                disabled={busy}
              />
            </div>
          </FormField>
          <FormField
            label="Start date"
            htmlFor="it-start"
            required
            hint="Day 1 of the trip. Each day's date follows from this."
            error={errors.startDate}
          >
            <input
              id="it-start"
              type="date"
              className={fieldInputClassName}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </FormField>
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
}
