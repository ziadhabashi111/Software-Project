'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';

export interface PublicSearchValues {
  q: string;
  country: string;
  city: string;
  minDays: string;
  maxDays: string;
}

const MAX_DAYS = 60;

/**
 * ITN-21 search form. The URL is the state: submitting pushes the filters to
 * `/itineraries/public?...` and the server page fetches with them. Obvious
 * mistakes are caught here; the backend's field errors come back via the page.
 */
export function PublicItinerarySearchForm({
  initial,
  serverErrors = {},
}: {
  initial: PublicSearchValues;
  serverErrors?: Record<string, string>;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>(serverErrors);

  const set = (key: keyof PublicSearchValues) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    const country = values.country.trim().toUpperCase();
    if (country && !/^[A-Z]{2}$/.test(country)) {
      found.country = 'Use a two-letter country code such as EG.';
    }
    const min = values.minDays ? Number(values.minDays) : undefined;
    const max = values.maxDays ? Number(values.maxDays) : undefined;
    for (const [key, n] of [['minDays', min], ['maxDays', max]] as const) {
      if (n !== undefined && (!Number.isInteger(n) || n < 1 || n > MAX_DAYS)) {
        found[key] = `Enter a whole number from 1 to ${MAX_DAYS}.`;
      }
    }
    if (min !== undefined && max !== undefined && !found.minDays && !found.maxDays && min > max) {
      found.maxDays = 'Most days must not be fewer than fewest days.';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const query = new URLSearchParams();
    if (values.q.trim()) query.set('q', values.q.trim());
    if (country) query.set('country', country);
    if (values.city.trim()) query.set('city', values.city.trim().toLowerCase());
    if (min !== undefined) query.set('minDays', String(min));
    if (max !== undefined) query.set('maxDays', String(max));
    const text = query.toString();
    router.push(text ? `/itineraries/public?${text}` : '/itineraries/public');
  }

  const input = (
    key: keyof PublicSearchValues,
    label: string,
    props: { type?: string; placeholder?: string; hint?: string; min?: number; max?: number },
  ) => (
    <FormField label={label} htmlFor={`it-${key}`} error={errors[key]} hint={props.hint}>
      <input
        id={`it-${key}`}
        type={props.type ?? 'text'}
        inputMode={props.type === 'number' ? 'numeric' : undefined}
        min={props.min}
        max={props.max}
        value={values[key]}
        placeholder={props.placeholder}
        onChange={(e) => set(key)(e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `it-${key}-error` : undefined}
        className={fieldInputClassName}
      />
    </FormField>
  );

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-4"
    >
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          {input('q', 'Keyword', { type: 'search', placeholder: 'Title, country or city' })}
        </div>
        {input('country', 'Country code', { placeholder: 'EG' })}
        {input('city', 'City', { placeholder: 'cairo', hint: 'City id, e.g. cairo' })}
        {input('minDays', 'Fewest days', { type: 'number', min: 1, max: MAX_DAYS })}
        {input('maxDays', 'Most days', { type: 'number', min: 1, max: MAX_DAYS })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Search</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setValues({ q: '', country: '', city: '', minDays: '', maxDays: '' });
            setErrors({});
            router.push('/itineraries/public');
          }}
        >
          Clear
        </Button>
      </div>
    </form>
  );
}
