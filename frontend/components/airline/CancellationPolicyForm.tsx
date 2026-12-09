'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { setCancellationPolicy } from '@/lib/api/airline';
import type { CancellationTier } from '@/lib/types/flights';

interface Row {
  days: string;
  percent: string;
}

const toRows = (tiers: CancellationTier[]): Row[] =>
  [...tiers]
    .sort((a, b) => b.daysBefore - a.daysBefore)
    .map((t) => ({ days: String(t.daysBefore), percent: String(t.refundPercent) }));

/**
 * The cancellation tiers (FLT-09). Each tier says "if the traveller cancels at
 * least N days before departure, refund P%". Every threshold is unique, a whole
 * number of 0 or more, and the refund is 0 to 100. The tier with the highest
 * threshold that does not exceed the days left applies; with none, the refund
 * is 0%. Saving replaces the whole list, so an empty list means no refunds.
 */
export function CancellationPolicyForm({
  airlineId,
  tiers,
}: {
  airlineId: string;
  tiers: CancellationTier[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>(toRows(tiers));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const change = (index: number, patch: Partial<Row>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problems: Record<string, string> = {};
    const parsed: CancellationTier[] = [];
    const seen = new Set<number>();
    rows.forEach((row, index) => {
      const days = Number(row.days);
      const percent = Number(row.percent);
      if (row.days.trim() === '' || !Number.isInteger(days) || days < 0) {
        problems[`tiers.${index}.daysBefore`] = 'Whole days, 0 or more.';
      } else if (seen.has(days)) {
        problems[`tiers.${index}.daysBefore`] = 'Each number of days can be used once.';
      }
      if (row.percent.trim() === '' || !(percent >= 0 && percent <= 100)) {
        problems[`tiers.${index}.refundPercent`] = '0 to 100.';
      }
      seen.add(days);
      parsed.push({ daysBefore: days, refundPercent: percent });
    });
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setBusy(true);
    setFormError('');
    try {
      await setCancellationPolicy(airlineId, parsed);
      toast.show('Cancellation policy saved.', 'success');
      router.refresh();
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
      aria-label="Cancellation policy"
    >
      {rows.length === 0 ? (
        <p className="mb-3 text-sm text-ink-muted">
          No tiers: a traveller who cancels is not refunded. Add a tier to give refunds.
        </p>
      ) : (
        <ul className="mb-3 space-y-3">
          {rows.map((row, index) => (
            <li key={index} className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <label htmlFor={`tier-days-${index}`} className="mb-1 block text-sm font-medium text-ink">
                  Days before departure
                </label>
                <input id={`tier-days-${index}`} className={fieldInputClassName} type="number" min="0" value={row.days} onChange={(e) => change(index, { days: e.target.value })} />
                {errors[`tiers.${index}.daysBefore`] && (
                  <p role="alert" className="mt-1 text-xs text-danger">{errors[`tiers.${index}.daysBefore`]}</p>
                )}
              </div>
              <div>
                <label htmlFor={`tier-percent-${index}`} className="mb-1 block text-sm font-medium text-ink">
                  Refund (%)
                </label>
                <input id={`tier-percent-${index}`} className={fieldInputClassName} type="number" min="0" max="100" value={row.percent} onChange={(e) => change(index, { percent: e.target.value })} />
                {errors[`tiers.${index}.refundPercent`] && (
                  <p role="alert" className="mt-1 text-xs text-danger">{errors[`tiers.${index}.refundPercent`]}</p>
                )}
              </div>
              <div className="sm:pt-6">
                <Button variant="ghost" onClick={() => setRows((current) => current.filter((_, i) => i !== index))}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {formError && <p role="alert" className="mb-3 text-sm text-danger">{formError}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="secondary" onClick={() => setRows((current) => [...current, { days: '', percent: '' }])}>
          Add a tier
        </Button>
        <Button type="submit" busy={busy}>
          Save cancellation policy
        </Button>
      </div>
    </form>
  );
}
