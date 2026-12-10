'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import {
  acceptHotelPolicies,
  getHotelReservation,
} from '@/lib/api/hotel-bookings';
import type {
  HotelPoliciesView,
  HotelReservation,
} from '@/lib/types/hotel-bookings';
import { errorCode, errorMessage } from './api-error';
import { HoldCountdown } from './HoldCountdown';
import {
  CancellationPolicy,
  linkClassName,
  Notice,
  Panel,
  RoomsTable,
  sectionTitleClassName,
  StayPanel,
} from './Parts';
import { PaymentSlot } from './PaymentSlot';

const CONFIRM_EVERY_MS = 2000;
const CONFIRM_TRIES = 30;

/**
 * After the hold (HTL-18): the countdown, the hotel policies with the
 * acceptance checkbox (PAY-02), then the payment step (PAY-01). The
 * reservation comes from the server; this part runs in the browser for the
 * timer, the acceptance and the wait for the backend's confirmation (HTL-17).
 */
export function Checkout({
  reservation,
  policies,
}: {
  reservation: HotelReservation;
  policies: HotelPoliciesView;
}) {
  const router = useRouter();
  const toast = useToast();
  const [accepted, setAccepted] = useState(policies.accepted);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  /** After Stripe succeeds in the browser: waiting for the backend to confirm. */
  const [confirming, setConfirming] = useState<'no' | 'waiting' | 'slow'>('no');

  const onExpired = useCallback(() => setExpired(true), []);
  const onPaid = useCallback(() => setConfirming('waiting'), []);

  // Only the backend's verified webhook confirms a reservation, so poll until it does.
  useEffect(() => {
    if (confirming !== 'waiting') return;
    let cancelled = false;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      getHotelReservation(reservation.id)
        .then((latest) => {
          if (cancelled) return;
          if (latest.status === 'CONFIRMED' || latest.status === 'COMPLETED') {
            router.replace(`/hotels/bookings/${latest.id}`);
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
  }, [confirming, reservation.id, router]);

  async function accept() {
    setBusy(true);
    setAcceptError(null);
    try {
      await acceptHotelPolicies(reservation.id);
      setAccepted(true);
      toast.show('Policies accepted. You can pay now.', 'success');
    } catch (error) {
      if (errorCode(error) === 'HOLD_EXPIRED') setExpired(true);
      else setAcceptError(errorMessage(error));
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
                href={`/hotels/bookings/${reservation.id}`}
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
    expired ||
    reservation.status !== 'PENDING_PAYMENT' ||
    !reservation.holdExpiresAt;

  if (holdOver) {
    return (
      <section aria-labelledby="expired-title" className="mt-6 space-y-3">
        <h2 id="expired-title" className={sectionTitleClassName}>
          This hold is no longer active
        </h2>
        <Notice tone="neutral">
          {reservation.status === 'CANCELLED'
            ? 'This booking was cancelled.'
            : 'The 10 minutes ran out, so the rooms were released and nothing was charged.'}
        </Notice>
        <p>
          <Link href="/hotels" className={linkClassName}>
            Search hotels again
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
        expiresAt={reservation.holdExpiresAt as string}
        onExpired={onExpired}
      />

      <StayPanel
        reservation={reservation}
        checkInTime={policies.stay?.checkInTime}
        checkOutTime={policies.stay?.checkOutTime}
      />
      <RoomsTable reservation={reservation} />
      <Panel title="Hotel policies">
        <h4 className="font-medium text-ink">Cancellation</h4>
        <div className="mt-1">
          <CancellationPolicy tiers={policies.cancellationTiers} />
        </div>
        {policies.stay?.checkInTime && policies.stay.checkOutTime && (
          <>
            <h4 className="mt-3 font-medium text-ink">
              Check-in and check-out
            </h4>
            <p className="mt-1">
              Check-in from {policies.stay.checkInTime}, check-out by{' '}
              {policies.stay.checkOutTime}.
            </p>
          </>
        )}
      </Panel>

      {accepted ? (
        <>
          <Notice tone="success">You accepted the hotel policies.</Notice>
          <PaymentSlot
            bookingId={reservation.id}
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
              I have read and accept the hotel&apos;s cancellation policy and
              check-in and check-out times.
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
