'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import type { DateRange } from '@/lib/types/hotels';
import { checkRange, fieldMessages } from './shared';

/**
 * A first-day / last-day pair (both included). The parent sends it and returns
 * an error message, or null on success. Dates stay `YYYY-MM-DD` strings; they
 * never pass through `new Date()`, which could shift a day.
 */
export function DateRangeForm({
  idPrefix,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  initial?: DateRange;
  submitLabel: string;
  onSubmit: (range: DateRange) => Promise<{ message?: string; error?: unknown } | null>;
  onCancel?: () => void;
}) {
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    const problem = checkRange(from, to);
    setFormError(problem ?? undefined);
    if (problem) return;
    setBusy(true);
    const failed = await onSubmit({ from, to });
    setBusy(false);
    if (failed) {
      const fields = fieldMessages(failed.error);
      setErrors(fields);
      setFormError(Object.keys(fields).length === 0 ? failed.message : undefined);
    } else if (!initial) {
      setFrom('');
      setTo('');
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={`${idPrefix}-from`} className="mb-1 block text-xs font-medium text-ink">
            First day
          </label>
          <input
            id={`${idPrefix}-from`}
            type="date"
            className={fieldInputClassName}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            required
          />
          {errors.from && <p role="alert" className="mt-1 text-xs text-danger">{errors.from}</p>}
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor={`${idPrefix}-to`} className="mb-1 block text-xs font-medium text-ink">
            Last day (included)
          </label>
          <input
            id={`${idPrefix}-to`}
            type="date"
            className={fieldInputClassName}
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            required
          />
          {errors.to && <p role="alert" className="mt-1 text-xs text-danger">{errors.to}</p>}
        </div>
        <div className="flex gap-2">
          <Button type="submit" busy={busy}>
            {submitLabel}
          </Button>
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={busy}>
              Cancel
            </Button>
          )}
        </div>
      </div>
      {formError && (
        <p role="alert" className="text-xs text-danger">
          {formError}
        </p>
      )}
    </form>
  );
}