'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  acceptFlightBookingPolicies,
  getFlightBooking,
} from '@/lib/api/flight-bookings';
import type { FlightBooking } from '@/lib/types/flight-bookings';
import { errorMessage } from './api-error';
import {
  linkClassName,
  Notice,
  PassengerTable,
  PolicyList,
  PriceBreakdown,
  sectionTitleClassName,
  SegmentCard,
} from './BookingParts';
import { HoldCountdown } from './HoldCountdown';
import { PaymentSlot } from './PaymentSlot';

const CONFIRM_EVERY_MS = 2000;
const CONFIRM_TRIES = 30;

/**
 * After the hold (FLT-22): the countdown, the airline policies with the
 * acceptance checkbox (PAY-02), then the payment step (PAY-01). The booking
 * comes from the server; this part runs in the browser for the timer, the
 * acceptance and the wait for the backend's confirmation.
 */
export function Checkout({
  booking,
  initiallyAccepted,
}: {
  booking: FlightBooking;
  initiallyAccepted: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [accepted, setAccepted] = useState(initiallyAccepted);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  /** After Stripe succeeds in the browser: waiting for the backend to confirm (FLT-23). */
  const [confirming, setConfirming] = useState<'no' | 'waiting' | 'slow'>('no');

  const onExpired = useCallback(() => setExpired(true), []);

  // Only the backend's verified webhook confirms a booking, so poll until it does.
  useEffect(() => {
    if (confirming !== 'waiting') return;
    let cancelled = false;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      getFlightBooking(booking.id)
        .then((latest) => {
          if (cancelled) return;
          if (latest.status === 'CONFIRMED' || latest.status === 'COMPLETED') {
            router.replace(`/flights/bookings/${latest.id}`);
          } else if (latest.status !== 'PENDING_PAYMENT') {
            setConfirming('no');
            setExpired(true);
          } else if (tries >= CONFIRM_TRIES) {
            setConfirming('slow');
          }
        })
        .catch(() => {
          if (!cancelled && tries >= CONFIRM_TRIES) setConfirming('slow');
        });
    }, CONFIRM_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [confirming, booking.id, router]);

  const onPaid = useCallback(() => setConfirming('waiting'), []);

  async function accept() {
    setBusy(true);
    setAcceptError(null);
    try {
      await acceptFlightBookingPolicies(booking.id);
      setAccepted(true);
      toast.show('Policies accepted. You can pay now.', 'success');
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'HOLD_EXPIRED') {
        setExpired(true);
      } else {
        setAcceptError(errorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  if (confirming !== 'no') {
    return (
      <section aria-labelledby="confirming-title" className="mt-6">
        <h2 id="confirming-title" className={sectionTitleClassName}>
          Confirming your booking
        </h2>
        {confirming === 'waiting' ? (
          <Loading label="Your payment went through. We are confirming your booking; this usually takes a few seconds. Please keep this page open." />
        ) : (
          <div className="mt-3">
            <Notice tone="warning">
              Your payment went through, but the confirmation is taking longer
              than usual. You do not need to pay again.{' '}
              <Link
                href={`/flights/bookings/${booking.id}`}
                className="underline"
              >
                Check your booking
              </Link>
            </Notice>
          </div>
        )}
      </section>
    );
  }

  const holdOver =
    expired || booking.status !== 'PENDING_PAYMENT' || !booking.holdExpiresAt;

  if (holdOver) {
    return (
      <section aria-labelledby="expired-title" className="mt-6 space-y-3">
        <h2 id="expired-title" className={sectionTitleClassName}>
          This hold is no longer active
        </h2>
        <Notice tone="neutral">
          {booking.status === 'CANCELLED'
            ? 'This booking was cancelled.'
            : 'The 10 minutes ran out, so the seats were released and nothing was charged.'}
        </Notice>
        <p>
          <Link href="/flights" className={linkClassName}>
            Search flights again
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="checkout-title" className="mt-6 space-y-4">
      <h2 id="checkout-title" className={sectionTitleClassName}>
        Review and pay
      </h2>
      <HoldCountdown
        expiresAt={booking.holdExpiresAt as string}
        onExpired={onExpired}
      />

      {booking.segments.map((segment, i) => (
        <SegmentCard
          key={segment.flightId}
          title={i === 0 ? 'Outbound' : 'Return'}
          segment={segment}
          currency={booking.currency}
        />
      ))}
      <PassengerTable
        passengers={booking.passengers}
        currency={booking.currency}
      />
      <PriceBreakdown price={booking.price} currency={booking.currency} />
      <PolicyList policies={booking.policies} currency={booking.currency} />

      {accepted ? (
        <>
          <Notice tone="success">You accepted the airline policies.</Notice>
          <PaymentSlot
            bookingId={booking.id}
            onSuccess={onPaid}
            onExpired={onExpired}
          />
        </>
      ) : (
        <div className="rounded-lg border border-border bg-surface p-4">
          <label
            htmlFor="accept-policies"
            className="flex items-start gap-2 text-sm text-ink"
          >
            <input
              id="accept-policies"
              type="checkbox"
              className="mt-1"
              checked={checked}
              disabled={busy}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <span>
              I have read and accept the airline&apos;s cancellation and baggage
              policies.
            </span>
          </label>
          {acceptError && (
            <div className="mt-3">
              <Notice tone="danger">{acceptError}</Notice>
            </div>
          )}
          <div className="mt-4">
            <Button disabled={!checked} busy={busy} onClick={accept}>
              Accept and continue to payment
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
