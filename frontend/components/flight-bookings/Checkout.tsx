'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  acceptFlightBookingPolicies,
  getFlightBooking,
  getFlightBookingPolicies,
} from '@/lib/api/flight-bookings';
import type { FlightBooking } from '@/lib/types/flight-bookings';
import { loginHref, readApiError } from './api-error';
import {
  PassengerTable,
  PolicyList,
  PriceBreakdown,
  SegmentCard,
} from './BookingParts';
import { HoldCountdown } from './HoldCountdown';

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string; status: number }
  | { state: 'ready'; booking: FlightBooking; accepted: boolean };

/**
 * After the hold (FLT-22): the countdown, the airline policies with the
 * acceptance checkbox (PAY-02), then the payment step (PAY-01).
 */
export function Checkout({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getFlightBooking(bookingId),
      getFlightBookingPolicies(bookingId),
    ])
      .then(([booking, policies]) => {
        if (cancelled) return;
        if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
          router.replace(`/flights/bookings/${booking.id}`);
          return;
        }
        setLoad({ state: 'ready', booking, accepted: policies.accepted });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const read = readApiError(error);
        setLoad({ state: 'error', message: read.message, status: read.status });
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, attempt, router]);

  const onExpired = useCallback(() => setExpired(true), []);

  async function accept() {
    setBusy(true);
    setAcceptError(null);
    try {
      await acceptFlightBookingPolicies(bookingId);
      setLoad((current) =>
        current.state === 'ready' ? { ...current, accepted: true } : current,
      );
    } catch (error) {
      const read = readApiError(error);
      if (read.code === 'HOLD_EXPIRED') setExpired(true);
      else setAcceptError(read.message);
    } finally {
      setBusy(false);
    }
  }

  if (load.state === 'loading') {
    return <p aria-busy="true">Loading your booking...</p>;
  }

  if (load.state === 'error') {
    if (load.status === 401) {
      return (
        <p role="alert">
          Log in to continue your booking.{' '}
          <Link href={loginHref(`/flights/book/${bookingId}`)}>Log in</Link>
        </p>
      );
    }
    if (load.status === 404) {
      return (
        <p role="alert">
          We could not find this booking.{' '}
          <Link href="/flights/bookings">My flight bookings</Link>
        </p>
      );
    }
    return (
      <p role="alert">
        {load.message}{' '}
        <button
          type="button"
          onClick={() => {
            setLoad({ state: 'loading' });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </p>
    );
  }

  const { booking, accepted } = load;
  const holdOver =
    expired || booking.status !== 'PENDING_PAYMENT' || !booking.holdExpiresAt;

  if (holdOver) {
    return (
      <section aria-labelledby="expired-title">
        <h2 id="expired-title">This hold is no longer active</h2>
        <p>
          {booking.status === 'CANCELLED'
            ? 'This booking was cancelled.'
            : 'The 10 minutes ran out, so the seats were released and nothing was charged.'}
        </p>
        <p>
          <Link href="/flights">Search flights again</Link>
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="checkout-title">
      <h2 id="checkout-title">Review and pay</h2>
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
          <p>You accepted the airline policies.</p>
          {/* Ziad's <PaymentStep bookingType="flight" bookingId onSuccess onExpired /> mounts here (PAY-01). */}
          <p role="status">
            Payment is not available yet: the payment step is being added.
          </p>
        </>
      ) : (
        <>
          <p>
            <input
              id="accept-policies"
              type="checkbox"
              checked={checked}
              disabled={busy}
              onChange={(e) => setChecked(e.target.checked)}
            />{' '}
            <label htmlFor="accept-policies">
              I have read and accept the airline&apos;s cancellation and baggage
              policies.
            </label>
          </p>
          {acceptError && <p role="alert">{acceptError}</p>}
          <button type="button" disabled={!checked || busy} onClick={accept}>
            {busy ? 'Saving...' : 'Accept and continue to payment'}
          </button>
        </>
      )}
    </section>
  );
}
