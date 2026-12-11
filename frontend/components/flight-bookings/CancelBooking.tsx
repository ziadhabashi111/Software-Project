'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import {
  cancelFlightBooking,
  previewFlightCancellation,
} from '@/lib/api/flight-bookings';
import { formatMoney } from '@/lib/format';
import type {
  CancellationResult,
  FlightBooking,
} from '@/lib/types/flight-bookings';
import { errorMessage } from './api-error';
import { Notice } from './BookingParts';

/**
 * FLT-26: cancel a Confirmed booking. The dialog first shows the refund the
 * backend computes right now, and only cancels after the user confirms (GEN-03).
 */
export function CancelBooking({ booking }: { booking: FlightBooking }) {
  const router = useRouter();
  const toast = useToast();
  const [preview, setPreview] = useState<CancellationResult['preview'] | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setError(null);
    try {
      const result = await previewFlightCancellation(booking.id);
      setPreview(result.preview);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const result = await cancelFlightBooking(booking.id);
      setPreview(null);
      toast.show(result.message, 'success');
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="danger" onClick={open} busy={busy && !preview}>
        Cancel booking
      </Button>
      {error && !preview && (
        <div className="mt-3">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      <ConfirmDialog
        open={preview !== null}
        title="Cancel this booking?"
        confirmLabel="Yes, cancel booking"
        busy={busy}
        onConfirm={confirm}
        onCancel={() => {
          setPreview(null);
          setError(null);
        }}
      >
        {preview && (
          <>
            <p>
              {booking.tripType === 'round-trip'
                ? 'Both flights of this round trip will be cancelled and the seats released.'
                : 'This flight will be cancelled and the seats released.'}{' '}
              This cannot be undone. Choose Cancel to keep your booking.
            </p>
            <p className="mt-3 text-ink">
              Refund:{' '}
              <strong>
                {formatMoney(preview.refundAmount, booking.currency)}
              </strong>{' '}
              ({preview.refundPercent}% of{' '}
              {formatMoney(booking.price.total, booking.currency)},{' '}
              {preview.daysBeforeDeparture} day(s) before departure)
            </p>
            {preview.refundAmount === 0 && (
              <p className="mt-3">
                Under the airline&apos;s policy, cancelling now gives no refund.
              </p>
            )}
            {error && (
              <div className="mt-3">
                <Notice tone="danger">{error}</Notice>
              </div>
            )}
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
