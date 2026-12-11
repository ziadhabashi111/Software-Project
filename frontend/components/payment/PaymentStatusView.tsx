'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { ApiRequestError } from '@/lib/api';
import { getPayment } from '@/lib/api/payments';
import { formatMoney } from '@/lib/format';
import type { PaymentView } from '@/lib/types/payments';
import { bookingPath, checkoutPath, paymentStatusBadge } from './status';

const WAITING = [
  'requires_payment_method',
  'requires_confirmation',
  'requires_action',
  'failed',
];

/** PAY-01: the status of one payment, with a way to pay again. */
export function PaymentStatusView({ paymentId }: { paymentId: string }) {
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getPayment(paymentId)
      .then((result) => {
        if (!cancelled) setPayment(result);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiRequestError && err.status === 404
            ? 'We could not find this payment.'
            : 'We could not load this payment. Please try again.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [paymentId, attempt]);

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          setError(null);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (!payment) return <Loading label="Loading your payment…" />;

  const badge = paymentStatusBadge(payment.status);
  const checkout = checkoutPath(payment.bookingType, payment.bookingId);
  const booking = bookingPath(payment.bookingType, payment.bookingId);

  return (
    <section
      aria-labelledby="payment-status-title"
      className="rounded-lg border border-border bg-surface p-4"
    >
      <h2
        id="payment-status-title"
        className="text-lg font-semibold text-ink"
      >
        Payment
      </h2>
      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
        <dt className="text-ink-muted">Status</dt>
        <dd className="m-0 sm:col-span-2">
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </dd>
        <dt className="text-ink-muted">Amount</dt>
        <dd className="m-0 sm:col-span-2">
          {formatMoney(payment.amount, payment.currency)}
        </dd>
      </dl>

      {WAITING.includes(payment.status) && (
        <p className="mt-4 text-sm text-ink">
          This payment is not complete yet.{' '}
          {checkout ? (
            <Link href={checkout} className="text-brand-700 hover:underline">
              Go back to checkout to pay again
            </Link>
          ) : (
            'Go back to your booking to pay again.'
          )}
        </p>
      )}
      {booking && (
        <p className="mt-2 text-sm">
          <Link href={booking} className="text-brand-700 hover:underline">
            View my booking
          </Link>
        </p>
      )}
    </section>
  );
}