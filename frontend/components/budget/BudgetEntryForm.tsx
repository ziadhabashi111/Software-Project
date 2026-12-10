'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { createBudgetEntry, updateBudgetEntry } from '@/lib/api/budget';
import { formatDate } from '@/lib/format';
import {
  BUDGET_CATEGORIES,
  type BudgetCategory,
  type BudgetEntry,
  type ItineraryDayRef,
} from '@/lib/types/budget';
import { errorMessage, fieldMessages } from './field-errors';

/**
 * Add or edit one budget entry of a day (ITN-14). The day cannot change when
 * editing: the backend only moves transport costs between days. The amount is
 * not negative and the currency must be a supported one; the backend checks
 * both again and its field errors are shown next to the field (GEN-02).
 */
export function BudgetEntryForm({
  itineraryId,
  days,
  cityName,
  currencies,
  defaultCurrency,
  initial,
  onSaved,
  onCancel,
}: {
  itineraryId: string;
  days: ItineraryDayRef[];
  cityName: (cityId: string) => string;
  currencies: string[];
  defaultCurrency: string;
  initial?: BudgetEntry;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const [dayId, setDayId] = useState(initial?.dayId ?? days[0]?.id ?? '');
  const [category, setCategory] = useState<BudgetCategory>(
    initial?.category ?? 'food',
  );
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);
  const [note, setNote] = useState(initial?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (amount.trim() === '' || Number.isNaN(value) || value < 0) {
      setErrors({ amount: 'Enter an amount of 0 or more.' });
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const body = {
        category,
        amount: value,
        currency,
        ...(note.trim() ? { note: note.trim() } : {}),
      };
      if (initial) await updateBudgetEntry(initial.id, body);
      else await createBudgetEntry(itineraryId, dayId, body);
      toast.show(initial ? 'Entry updated.' : 'Entry added.', 'success');
      onSaved();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-4"
      aria-label={initial ? 'Edit budget entry' : 'Add budget entry'}
    >
      <h3 className="mb-3 font-medium text-ink">
        {initial ? 'Edit budget entry' : 'Add a budget entry'}
      </h3>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField label="Day" htmlFor="entry-day" required error={errors.dayId}>
          <select
            id="entry-day"
            className={fieldInputClassName}
            value={dayId}
            disabled={Boolean(initial)}
            onChange={(e) => setDayId(e.target.value)}
          >
            {days.map((day) => (
              <option key={day.id} value={day.id}>
                Day {day.number} · {formatDate(day.date)} · {cityName(day.city)}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Category"
          htmlFor="entry-category"
          required
          error={errors.category}
          hint="Activity costs you added to a day already count under Activities."
        >
          <select
            id="entry-category"
            className={fieldInputClassName}
            value={category}
            onChange={(e) => setCategory(e.target.value as BudgetCategory)}
          >
            {BUDGET_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Amount" htmlFor="entry-amount" required error={errors.amount}>
          <input
            id="entry-amount"
            className={fieldInputClassName}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </FormField>
        <FormField label="Currency" htmlFor="entry-currency" required error={errors.currency}>
          <select
            id="entry-currency"
            className={fieldInputClassName}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {[...new Set([currency, ...currencies])].map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <FormField label="Note" htmlFor="entry-note" error={errors.note}>
        <input
          id="entry-note"
          className={fieldInputClassName}
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
      {formError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {initial ? 'Save changes' : 'Add entry'}
        </Button>
      </div>
    </form>
  );
}
