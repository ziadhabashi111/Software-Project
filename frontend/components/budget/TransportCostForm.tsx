'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { createTransportCost, updateTransportCost } from '@/lib/api/budget';
import { formatDate } from '@/lib/format';
import {
  TRANSPORT_MODES,
  type CityOption,
  type ItineraryDayRef,
  type TransportCost,
  type TransportMode,
} from '@/lib/types/budget';
import { errorMessage, fieldMessages } from './field-errors';

/**
 * Add or edit a transport cost between two cities (ITN-16): mode, from-city,
 * to-city, amount, currency and the day it belongs to. The two cities must
 * differ; the backend checks that and the city list again.
 */
export function TransportCostForm({
  itineraryId,
  days,
  cities,
  cityName,
  currencies,
  defaultCurrency,
  initial,
  onSaved,
  onCancel,
}: {
  itineraryId: string;
  days: ItineraryDayRef[];
  cities: CityOption[];
  cityName: (cityId: string) => string;
  currencies: string[];
  defaultCurrency: string;
  initial?: TransportCost;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const [dayId, setDayId] = useState(initial?.dayId ?? days[0]?.id ?? '');
  const [mode, setMode] = useState<TransportMode>(initial?.mode ?? 'train');
  const [fromCity, setFromCity] = useState(
    initial?.fromCity ?? days[0]?.city ?? cities[0]?.cityId ?? '',
  );
  const [toCity, setToCity] = useState(initial?.toCity ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    const problems: Record<string, string> = {};
    if (amount.trim() === '' || Number.isNaN(value) || value < 0) {
      problems.amount = 'Enter an amount of 0 or more.';
    }
    if (!toCity) problems.toCity = 'Choose the city you travel to.';
    if (toCity && toCity === fromCity) {
      problems.toCity = 'Choose two different cities.';
    }
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const body = { dayId, mode, fromCity, toCity, amount: value, currency };
      if (initial) await updateTransportCost(initial.id, body);
      else await createTransportCost(itineraryId, body);
      toast.show(initial ? 'Transport updated.' : 'Transport added.', 'success');
      onSaved();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const cityOptions = (
    <>
      <option value="">Choose a city</option>
      {cities.map((city) => (
        <option key={city.cityId} value={city.cityId}>
          {city.name}
        </option>
      ))}
    </>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-4"
      aria-label={initial ? 'Edit transport cost' : 'Add transport cost'}
    >
      <h3 className="mb-3 font-medium text-ink">
        {initial ? 'Edit transport cost' : 'Add a transport cost between cities'}
      </h3>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField label="Day" htmlFor="transport-day" required error={errors.dayId}>
          <select
            id="transport-day"
            className={fieldInputClassName}
            value={dayId}
            onChange={(e) => setDayId(e.target.value)}
          >
            {days.map((day) => (
              <option key={day.id} value={day.id}>
                Day {day.number} · {formatDate(day.date)} · {cityName(day.city)}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Mode" htmlFor="transport-mode" required error={errors.mode}>
          <select
            id="transport-mode"
            className={fieldInputClassName}
            value={mode}
            onChange={(e) => setMode(e.target.value as TransportMode)}
          >
            {TRANSPORT_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="From city" htmlFor="transport-from" required error={errors.fromCity}>
          <select
            id="transport-from"
            className={fieldInputClassName}
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
          >
            {cityOptions}
          </select>
        </FormField>
        <FormField label="To city" htmlFor="transport-to" required error={errors.toCity}>
          <select
            id="transport-to"
            className={fieldInputClassName}
            value={toCity}
            onChange={(e) => setToCity(e.target.value)}
          >
            {cityOptions}
          </select>
        </FormField>
        <FormField label="Amount" htmlFor="transport-amount" required error={errors.amount}>
          <input
            id="transport-amount"
            className={fieldInputClassName}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </FormField>
        <FormField label="Currency" htmlFor="transport-currency" required error={errors.currency}>
          <select
            id="transport-currency"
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
          {initial ? 'Save changes' : 'Add transport'}
        </Button>
      </div>
    </form>
  );
}
