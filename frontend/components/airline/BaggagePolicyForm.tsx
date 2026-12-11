'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { setBaggagePolicy } from '@/lib/api/airline';
import type { BaggagePolicy } from '@/lib/types/flights';

/**
 * The extra baggage policy (FLT-08): the price of one extra bag (above 0) and
 * how many extra bags a passenger may add (0 or more). An extra bag has the
 * same weight limit as the free bags of the cabin, so no weight is asked here.
 */
export function BaggagePolicyForm({
  airlineId,
  policy,
}: {
  airlineId: string;
  policy: BaggagePolicy | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [price, setPrice] = useState(policy ? String(policy.extraBagPrice) : '');
  const [max, setMax] = useState(policy ? String(policy.maxExtraBags) : '');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const extraBagPrice = Number(price);
    const maxExtraBags = Number(max);
    const problems: Record<string, string> = {};
    if (price.trim() === '' || !(extraBagPrice > 0)) problems.extraBagPrice = 'Enter a price above 0.';
    if (max.trim() === '' || !Number.isInteger(maxExtraBags) || maxExtraBags < 0) {
      problems.maxExtraBags = 'Enter a whole number, 0 or more.';
    }
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setBusy(true);
    setFormError('');
    try {
      await setBaggagePolicy(airlineId, { extraBagPrice, maxExtraBags });
      toast.show('Baggage policy saved.', 'success');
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
      aria-label="Extra baggage policy"
    >
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField label="Price per extra bag (USD)" htmlFor="bag-price" required error={errors.extraBagPrice}>
          <input id="bag-price" className={fieldInputClassName} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </FormField>
        <FormField
          label="Most extra bags per passenger"
          htmlFor="bag-max"
          required
          error={errors.maxExtraBags}
          hint="0 means passengers cannot add extra bags."
        >
          <input id="bag-max" className={fieldInputClassName} type="number" min="0" value={max} onChange={(e) => setMax(e.target.value)} />
        </FormField>
      </div>
      {formError && <p role="alert" className="mb-3 text-sm text-danger">{formError}</p>}
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          Save baggage policy
        </Button>
      </div>
    </form>
  );
}
