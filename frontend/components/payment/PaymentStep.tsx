'use client';

import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { ApiRequestError } from '@/lib/api';
import { startPayment } from '@/lib/api/payments';
import { formatMoney } from '@/lib/format';
import type { PaymentBookingType, PaymentView } from '@/lib/types/payments';
import { CardForm } from './CardForm';

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function messageOf(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : 'Could not reach the server. Check your connection and try again.';
}

export interface PaymentStepProps {
  bookingType: PaymentBookingType;
  bookingId: string;
  onSuccess: () => void;
  onExpired: () => void;
}

/** PAY-01: starts the payment, then shows Stripe's card fields. */
export function PaymentStep({
  bookingType,
  bookingId,
  onSuccess,
  onExpired,
}: PaymentStepProps) {
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    startPayment(bookingType, bookingId)
      .then((result) => {
        if (!cancelled) setPayment(result);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiRequestError && err.code === 'HOLD_EXPIRED') {
          onExpired();
        } else if (
          err instanceof ApiRequestError &&
          err.code === 'ALREADY_PAID'
        ) {
          onSuccess();
        } else {
          setError(messageOf(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [bookingType, bookingId, attempt, onExpired, onSuccess]);

  if (!stripePromise) {
    return (
      <ErrorState
        title="Payment is not set up"
        message="The Stripe publishable key is missing. Add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY to frontend/.env.local and restart the app."
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="We could not start the payment"
        message={error}
        onRetry={() => {
          setError(null);
          setPayment(null);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (!payment?.clientSecret) {
    return <Loading label="Preparing your payment…" />;
  }

  return (
    <section
      aria-labelledby="payment-title"
      className="rounded-lg border border-border bg-surface p-4"
    >
      <h3 id="payment-title" className="mb-4 text-base font-semibold text-ink">
        Payment
      </h3>
      <Elements
        key={payment.clientSecret}
        stripe={stripePromise}
        options={{ clientSecret: payment.clientSecret }}
      >
        <CardForm
          amountLabel={formatMoney(payment.amount, payment.currency)}
          onSuccess={onSuccess}
        />
      </Elements>
    </section>
  );
}