'use client';

import { useRef, useState } from 'react';
import {
  cancelFlightBooking,
  previewFlightCancellation,
} from '@/lib/api/flight-bookings';
import type {
  CancellationResult,
  FlightBooking,
} from '@/lib/types/flight-bookings';
import { readApiError } from './api-error';
import { money } from './format';

/**
 * FLT-26: cancel a Confirmed booking. The dialog first shows the refund the
 * backend computes right now, and only cancels after the user confirms (GEN-03).
 * Uses the native dialog until the shell's ConfirmDialog lands.
 */
export function CancelBooking({
  booking,
  onCancelled,
}: {
  booking: FlightBooking;
  onCancelled: (result: CancellationResult) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<CancellationResult['preview'] | null>(
    null,
  );
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setError(null);
    try {
      const result = await previewFlightCancellation(booking.id);
      setPreview(result.preview);
      dialog.current?.showModal();
      setIsOpen(true);
    } catch (caught) {
      setError(readApiError(caught).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const result = await cancelFlightBooking(booking.id);
      dialog.current?.close();
      onCancelled(result);
    } catch (caught) {
      setError(readApiError(caught).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={open} disabled={busy}>
        Cancel booking
      </button>
      {error && !isOpen && <p role="alert">{error}</p>}

      <dialog
        ref={dialog}
        aria-labelledby="cancel-title"
        onClose={() => setIsOpen(false)}
      >
        <h2 id="cancel-title">Cancel this booking?</h2>
        {preview && (
          <>
            <p>
              {booking.tripType === 'round-trip'
                ? 'Both flights of this round trip will be cancelled and the seats released.'
                : 'This flight will be cancelled and the seats released.'}{' '}
              This cannot be undone.
            </p>
            <dl>
              <dt>Days before departure</dt>
              <dd>{preview.daysBeforeDeparture}</dd>
              <dt>Refund</dt>
              <dd>
                <strong>
                  {money(preview.refundAmount, booking.currency)} (
                  {preview.refundPercent}% of{' '}
                  {money(booking.price.total, booking.currency)})
                </strong>
              </dd>
            </dl>
            {preview.refundAmount === 0 && (
              <p>
                Under the airline&apos;s policy, cancelling now gives no refund.
              </p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          disabled={busy}
        >
          Keep booking
        </button>{' '}
        <button type="button" onClick={confirm} disabled={busy}>
          {busy ? 'Cancelling...' : 'Yes, cancel booking'}
        </button>
      </dialog>
    </>
  );
}
