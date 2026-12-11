'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import {
  confirmFlightChange,
  getFlightBooking,
  previewFlightChange,
} from '@/lib/api/flight-bookings';
import { formatMoney } from '@/lib/format';
import type { CabinClass, FlightChangeView } from '@/lib/types/flight-bookings';
import type { FlightSearchItem } from '@/lib/types/flights';
import { actionError, errorCode } from './api-error';
import { Facts, Notice, sectionTitleClassName } from './BookingParts';
import { ChangePaymentSlot } from './ChangePaymentSlot';
import { airportTime, duration } from './format';
import { HoldCountdown } from './HoldCountdown';
import type { SegmentIndex } from './ManageParts';

const APPLIED_EVERY_MS = 2000;
const APPLIED_TRIES = 30;

/** A dearer change waiting for its fare difference to be paid. */
interface HeldChange {
  changeId: string;
  holdExpiresAt: string;
  flightId: string;
  difference: number;
  currency: string;
}

type Waiting = 'no' | 'waiting' | 'slow' | 'ended';

function outcomeText(preview: FlightChangeView): string {
  const amount = formatMoney(Math.abs(preview.difference), preview.currency);
  switch (preview.action) {
    case 'pay':
      return `You pay ${amount} more. The new seats are held for 10 minutes while you pay; your current flight stays booked until the payment is confirmed.`;
    case 'refund':
      return `You get ${amount} back to your card. The change is made at once.`;
    case 'none':
      return 'The price stays the same. The change is made at once.';
  }
}

/**
 * FLT-27: move one flight of a Confirmed booking to another flight of the
 * same airline, route and cabin. "Choose" asks the backend for the fare
 * difference; the dialog shows it; confirming makes the change. Same or
 * cheaper is applied at once (a lower fare is refunded); dearer holds the new
 * seats and waits for the difference to be paid (PAY-01), after which the
 * backend's webhook applies it and this page waits for that.
 */
export function ChangeFlight({
  bookingId,
  segmentIndex,
  cabinClass,
  flights,
}: {
  bookingId: string;
  segmentIndex: SegmentIndex;
  cabinClass: CabinClass;
  flights: FlightSearchItem[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [choosing, setChoosing] = useState<string | null>(null);
  const [preview, setPreview] = useState<FlightChangeView | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [held, setHeld] = useState<HeldChange | null>(null);
  const [expired, setExpired] = useState(false);
  const [waiting, setWaiting] = useState<Waiting>('no');

  const showToast = toast.show;
  const bookingPath = `/flights/bookings/${bookingId}`;
  const onExpired = useCallback(() => setExpired(true), []);
  const onPaid = useCallback(() => setWaiting('waiting'), []);

  // Only the backend's verified webhook applies a paid change, so poll the
  // booking until this flight is the new one.
  useEffect(() => {
    if (waiting !== 'waiting' || !held) return;
    let cancelled = false;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      getFlightBooking(bookingId)
        .then((latest) => {
          if (cancelled) return;
          if (latest.segments[segmentIndex]?.flightId === held.flightId) {
            showToast('Your booking is changed.', 'success');
            router.replace(bookingPath);
          } else if (latest.status !== 'CONFIRMED') {
            setWaiting('ended');
          } else if (tries >= APPLIED_TRIES) {
            setWaiting('slow');
          }
        })
        .catch(() => {
          if (!cancelled && tries >= APPLIED_TRIES) setWaiting('slow');
        });
    }, APPLIED_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [waiting, held, bookingId, segmentIndex, bookingPath, router, showToast]);

  /** Conflicts that end the attempt: close the dialog and say why. */
  function failed(caught: unknown) {
    const code = errorCode(caught);
    setPreview(null);
    setDialogError(null);
    if (code === 'PRICE_CHANGED') {
      setError(
        'The fare changed since you looked. Choose the flight again to see the new price.',
      );
      return;
    }
    setError(actionError(caught));
    // The flight filled up, or the booking or flight changed meanwhile:
    // re-read the page so it shows what is true now.
    if (code === 'SEATS_UNAVAILABLE' || code === 'NOT_CHANGEABLE') {
      router.refresh();
    }
  }

  async function choose(flightId: string) {
    setChoosing(flightId);
    setError(null);
    try {
      setPreview(
        await previewFlightChange(bookingId, { segmentIndex, flightId }),
      );
    } catch (caught) {
      failed(caught);
    } finally {
      setChoosing(null);
    }
  }

  async function confirm() {
    if (!preview) return;
    setConfirming(true);
    setDialogError(null);
    const flightId = preview.newFlight.flightId;
    try {
      const result = await confirmFlightChange(bookingId, {
        segmentIndex,
        flightId,
      });
      setPreview(null);
      if (result.changed) {
        toast.show(
          result.action === 'refund'
            ? `Your booking is changed. ${formatMoney(-result.difference, result.currency)} is refunded to your card.`
            : 'Your booking is changed.',
          'success',
        );
        router.push(bookingPath);
      } else if (result.changeId && result.holdExpiresAt) {
        setExpired(false);
        setHeld({
          changeId: result.changeId,
          holdExpiresAt: result.holdExpiresAt,
          flightId,
          difference: result.difference,
          currency: result.currency,
        });
      } else {
        setError('The change could not be made. Please try again.');
        router.refresh();
      }
    } catch (caught) {
      const code = errorCode(caught);
      if (code) failed(caught);
      else setDialogError(actionError(caught));
    } finally {
      setConfirming(false);
    }
  }

  if (held) {
    return (
      <HeldChangeView
        held={held}
        expired={expired}
        waiting={waiting}
        bookingPath={bookingPath}
        onExpired={onExpired}
        onPaid={onPaid}
        onRestart={() => {
          setHeld(null);
          setExpired(false);
          router.refresh();
        }}
      />
    );
  }

  return (
    <section aria-labelledby="change-options-title" className="space-y-3">
      <h2 id="change-options-title" className={sectionTitleClassName}>
        Other flights
      </h2>
      {error && <Notice tone="danger">{error}</Notice>}
      <ul className="space-y-3">
        {flights.map((flight) => {
          const cabin = flight.cabins.find((c) => c.cabinClass === cabinClass);
          return (
            <li
              key={flight.id}
              className="rounded-lg border border-border bg-surface p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="text-sm text-ink">
                  <p className="font-semibold">
                    {flight.airline.name} {flight.flightNumber}
                  </p>
                  <Facts
                    rows={[
                      ['Departs', airportTime(flight.departure)],
                      ['Arrives', airportTime(flight.arrival)],
                      ['Duration', duration(flight.durationMinutes)],
                      [
                        `${cabinClass} fare`,
                        `${formatMoney(cabin?.price)} per seat`,
                      ],
                    ]}
                  />
                </div>
                <Button
                  variant="secondary"
                  busy={choosing === flight.id}
                  disabled={choosing !== null}
                  onClick={() => choose(flight.id)}
                  aria-label={`Choose flight ${flight.flightNumber}`}
                >
                  Choose
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={preview !== null}
        title="Change to this flight?"
        confirmLabel={
          preview?.action === 'pay' ? 'Hold seats and pay' : 'Change flight'
        }
        confirmVariant="primary"
        busy={confirming}
        onConfirm={confirm}
        onCancel={() => {
          setPreview(null);
          setDialogError(null);
        }}
      >
        {preview && (
          <>
            <p className="text-ink">
              {preview.newFlight.airline.name} {preview.newFlight.flightNumber},
              departs {airportTime(preview.newFlight.departure)}.
            </p>
            <div className="mt-3">
              <Facts
                rows={[
                  [
                    'Current flight',
                    formatMoney(preview.currentSegmentTotal, preview.currency),
                  ],
                  [
                    'New flight',
                    formatMoney(preview.newSegmentTotal, preview.currency),
                  ],
                  [
                    'New booking total',
                    formatMoney(preview.newTotal, preview.currency),
                  ],
                ]}
              />
            </div>
            <p className="mt-3 font-medium text-ink">{outcomeText(preview)}</p>
            <p className="mt-3">
              Seats chosen on your current flight are not carried over; you can
              choose new ones after the change.
            </p>
            {dialogError && (
              <div className="mt-3">
                <Notice tone="danger">{dialogError}</Notice>
              </div>
            )}
          </>
        )}
      </ConfirmDialog>
    </section>
  );
}

/** The dearer change: the hold countdown, the payment, then the wait for the webhook. */
function HeldChangeView({
  held,
  expired,
  waiting,
  bookingPath,
  onExpired,
  onPaid,
  onRestart,
}: {
  held: HeldChange;
  expired: boolean;
  waiting: Waiting;
  bookingPath: string;
  onExpired: () => void;
  onPaid: () => void;
  onRestart: () => void;
}) {
  if (waiting === 'waiting') {
    return (
      <Loading label="Your payment went through. We are applying the change; this usually takes a few seconds. Please keep this page open." />
    );
  }
  if (waiting === 'slow' || waiting === 'ended') {
    return (
      <Notice tone="warning">
        {waiting === 'slow'
          ? 'Your payment went through, but the change is taking longer than usual. You do not need to pay again.'
          : 'This booking changed while we were waiting. If the payment could not be used, it is refunded.'}{' '}
        <Link href={bookingPath} className="underline">
          Check your booking
        </Link>
      </Notice>
    );
  }
  if (expired) {
    return (
      <div className="space-y-3">
        <Notice tone="neutral">
          The time to pay ran out, so the new seats were released and nothing
          was charged. Your booking keeps its current flight.
        </Notice>
        <Button variant="secondary" onClick={onRestart}>
          Choose a flight again
        </Button>
      </div>
    );
  }
  return (
    <section aria-labelledby="change-pay-title" className="space-y-3">
      <h2 id="change-pay-title" className={sectionTitleClassName}>
        Pay the fare difference
      </h2>
      <HoldCountdown expiresAt={held.holdExpiresAt} onExpired={onExpired} />
      <p className="text-sm text-ink">
        Amount to pay:{' '}
        <strong>{formatMoney(held.difference, held.currency)}</strong>. Your
        current flight stays booked until the payment is confirmed.
      </p>
      <ChangePaymentSlot
        changeId={held.changeId}
        onSuccess={onPaid}
        onExpired={onExpired}
      />
    </section>
  );
}
