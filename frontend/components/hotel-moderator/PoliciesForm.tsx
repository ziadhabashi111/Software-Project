'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { setHotelPolicies } from '@/lib/api/hotels';
import {
  HOTEL_LIMITS,
  type CancellationTier,
  type ModeratorHotel,
} from '@/lib/types/hotels';
import {
  errorMessage,
  fieldMessages,
  sectionClassName,
  sectionTitleClassName,
} from './shared';

/** One editable tier row; the inputs keep text so a half-typed number is not lost. */
interface TierRow {
  key: number;
  daysBefore: string;
  refundPercent: string;
}

let nextKey = 0;
const toRow = (tier?: CancellationTier): TierRow => ({
  key: nextKey++,
  daysBefore: tier ? String(tier.daysBefore) : '',
  refundPercent: tier ? String(tier.refundPercent) : '',
});

/** Quick checks matching the backend rules; it checks again. */
function checkTiers(rows: TierRow[]): CancellationTier[] | string {
  const tiers: CancellationTier[] = [];
  const seen = new Set<number>();
  for (const [i, row] of rows.entries()) {
    const days = Number(row.daysBefore);
    const percent = Number(row.refundPercent);
    const n = i + 1;
    if (row.daysBefore === '' || !Number.isInteger(days) || days < 0) {
      return `Tier ${n}: days before check-in must be a whole number, 0 or more.`;
    }
    if (row.refundPercent === '' || Number.isNaN(percent) || percent < 0 || percent > 100) {
      return `Tier ${n}: the refund must be between 0 and 100%.`;
    }
    if (seen.has(days)) return `Two tiers use ${days} days. Each threshold must be different.`;
    seen.add(days);
    tiers.push({ daysBefore: days, refundPercent: percent });
  }
  return tiers;
}

/**
 * HTL-09, HTL-10: standard check-in and check-out times, and the cancellation
 * tiers. Saving sends the whole tier list, which replaces the old one.
 */
export function PoliciesForm({ hotel }: { hotel: ModeratorHotel }) {
  const router = useRouter();
  const toast = useToast();
  const [checkIn, setCheckIn] = useState(hotel.checkInTime);
  const [checkOut, setCheckOut] = useState(hotel.checkOutTime);
  const [rows, setRows] = useState<TierRow[]>(() =>
    hotel.cancellationPolicy.map(toRow),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function update(key: number, patch: Partial<TierRow>) {
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setFormError(undefined);
    const tiers = checkTiers(rows);
    if (typeof tiers === 'string') {
      setFormError(tiers);
      return;
    }
    setBusy(true);
    try {
      await setHotelPolicies(hotel.id, {
        checkInTime: checkIn,
        checkOutTime: checkOut,
        tiers,
      });
      toast.show('Policies saved.', 'success');
      router.refresh();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  /** A backend error for one tier row, e.g. `tiers.1.refundPercent`. */
  const tierError = (i: number) =>
    errors[`tiers.${i}.daysBefore`] ?? errors[`tiers.${i}.refundPercent`] ?? errors[`tiers.${i}`];

  return (
    <section aria-labelledby="policies-title" className={sectionClassName}>
      <h2 id="policies-title" className={sectionTitleClassName}>
        Check-in, check-out and cancellation
      </h2>
      <form onSubmit={onSubmit} noValidate className="mt-4">
        <div className="grid gap-x-4 sm:grid-cols-2">
          <FormField label="Check-in from" htmlFor="check-in" error={errors.checkInTime} required>
            <input
              id="check-in"
              type="time"
              className={fieldInputClassName}
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              required
            />
          </FormField>
          <FormField label="Check-out by" htmlFor="check-out" error={errors.checkOutTime} required>
            <input
              id="check-out"
              type="time"
              className={fieldInputClassName}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              required
            />
          </FormField>
        </div>

        <fieldset className="mb-4">
          <legend className="mb-1 text-sm font-medium text-ink">Cancellation tiers</legend>
          <p className="mb-3 text-xs text-ink-muted">
            A cancellation refunds the percentage of the tier with the most days that is not
            more than the days left before check-in. With no matching tier, nothing is refunded.
          </p>
          {rows.length === 0 ? (
            <p className="mb-3 text-sm text-ink-muted">
              No tiers: cancelled reservations get no refund.
            </p>
          ) : (
            <ul className="mb-3 flex flex-col gap-3">
              {rows.map((row, i) => (
                <li key={row.key} className="rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`tier-days-${row.key}`}
                        className="mb-1 block text-xs font-medium text-ink"
                      >
                        Days before check-in (at least)
                      </label>
                      <input
                        id={`tier-days-${row.key}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        className={fieldInputClassName}
                        value={row.daysBefore}
                        onChange={(e) => update(row.key, { daysBefore: e.target.value })}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`tier-percent-${row.key}`}
                        className="mb-1 block text-xs font-medium text-ink"
                      >
                        Refund %
                      </label>
                      <input
                        id={`tier-percent-${row.key}`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        className={fieldInputClassName}
                        value={row.refundPercent}
                        onChange={(e) => update(row.key, { refundPercent: e.target.value })}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setRows((c) => c.filter((r) => r.key !== row.key))}
                      aria-label={`Remove tier ${i + 1}`}
                    >
                      Remove
                    </Button>
                  </div>
                  {tierError(i) && (
                    <p role="alert" className="mt-1 text-xs text-danger">
                      {tierError(i)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="secondary"
            onClick={() => setRows((c) => [...c, toRow()])}
            disabled={rows.length >= HOTEL_LIMITS.cancellationTiers}
          >
            Add tier
          </Button>
          {errors.tiers && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.tiers}
            </p>
          )}
        </fieldset>

        {formError && (
          <p role="alert" className="mb-3 text-sm text-danger">
            {formError}
          </p>
        )}
        <Button type="submit" busy={busy}>
          Save policies
        </Button>
      </form>
    </section>
  );
}