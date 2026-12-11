'use client';

import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';

/** Stripe's own card fields. No card data ever touches our code. */
export function CardForm({
  amountLabel,
  onSuccess,
}: {
  amountLabel: string;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedBefore, setFailedBefore] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: window.location.href },
    });

    if (result.error) {
      setError(result.error.message ?? 'The payment failed. Please try again.');
      setFailedBefore(true);
      setBusy(false);
      return;
    }
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <PaymentElement />
      {error && (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-bg p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}
      <Button type="submit" busy={busy} disabled={!stripe || !elements}>
        {failedBefore ? `Try again: pay ${amountLabel}` : `Pay ${amountLabel}`}
      </Button>
    </form>
  );
}