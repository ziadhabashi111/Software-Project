'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { ApiRequestError } from '@/lib/api';
import { getRefund } from '@/lib/api/payments';
import { formatMoney } from '@/lib/format';
import type { RefundView } from '@/lib/types/payments';
import { bookingPath, refundStatusBadge } from './status';

const POLL_EVERY_MS = 5000;

/** PAY-03: the status of one refund. Updates by itself while it is Pending. */
export function RefundStatusView({ refundId }: { refundId: string }) {
  const [refund, setRefund] = useState<RefundView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getRefund(refundId)
      .then((result) => {
        if (!cancelled) setRefund(result);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiRequestError && err.status === 404
            ? 'We could not find this refund.'
            : 'We could not load this refund. Please try again.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [refundId, attempt]);

  // While the refund is Pending, ask again until it reaches its final state.
  useEffect(() => {
    if (refund?.status !== 'PENDING') return;
    const timer = setInterval(() => {
      getRefund(refundId)
        .then(setRefund)
        .catch(() => undefined);
    }, POLL_EVERY_MS);
    return () => clearInterval(timer);
  }, [refund?.status, refundId]);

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
  if (!refund) return <Loading label="Loading your refund…" />;

  const badge = refundStatusBadge(refund.status);
  const booking = bookingPath(refund.bookingType, refund.bookingId);

  return (
    <section
      aria-labelledby="refund-status-title"
      className="rounded-lg border border-border bg-surface p-4"
    >
      <h2 id="refund-status-title" className="text-lg font-semibold text-ink">
        Refund
      </h2>
      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
        <dt className="text-ink-muted">Status</dt>
        <dd className="m-0 sm:col-span-2">
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </dd>
        <dt className="text-ink-muted">Amount</dt>
        <dd className="m-0 sm:col-span-2">
          {formatMoney(refund.amount, refund.currency)}
          {refund.percentage !== undefined && ` (${refund.percentage}%)`}
        </dd>
      </dl>

      {refund.status === 'PENDING' && (
        <p className="mt-4 text-sm text-ink-muted" role="status">
          Your refund is being processed. This page updates by itself.
        </p>
      )}
      {refund.status === 'FAILED' && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger/30 bg-danger-bg p-3 text-sm text-danger"
        >
          The refund could not be sent.
          {refund.failureReason ? ` Reason: ${refund.failureReason}.` : ''}{' '}
          Please contact support and quote this refund id: {refund.refundId}
        </p>
      )}
      {booking && (
        <p className="mt-4 text-sm">
          <Link href={booking} className="text-brand-700 hover:underline">
            View my booking
          </Link>
        </p>
      )}
    </section>
  );
}