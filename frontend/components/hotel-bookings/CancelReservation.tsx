'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import {
  cancelHotelReservation,
  previewHotelCancellation,
} from '@/lib/api/hotel-bookings';
import { formatMoney } from '@/lib/format';
import type {
  CancellationPreview,
  HotelReservation,
} from '@/lib/types/hotel-bookings';
import { errorCode, errorMessage } from './api-error';
import { Notice } from './Parts';

/** Codes that mean the reservation can no longer be cancelled at all. */
const NOT_CANCELLABLE = new Set(['NOT_CANCELLABLE', 'CHECK_IN_REACHED']);

/**
 * HTL-21: cancel a Confirmed reservation before check-in. The dialog first
 * shows the refund the backend computes right now, and only cancels after the
 * user confirms (GEN-03). Every room is released together.
 */
export function CancelReservation({
  reservation,
}: {
  reservation: HotelReservation;
}) {
  const router = useRouter();
  const toast = useToast();
  const [preview, setPreview] = useState<CancellationPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fail(caught: unknown) {
    const code = errorCode(caught);
    if (code && NOT_CANCELLABLE.has(code)) {
      setPreview(null);
      setError(
        code === 'CHECK_IN_REACHED'
          ? 'Check-in day has arrived, so this booking can no longer be cancelled.'
          : 'This booking can no longer be cancelled.',
      );
      router.refresh();
    } else {
      setError(errorMessage(caught));
    }
  }

  async function open() {
    setBusy(true);
    setError(null);
    try {
      setPreview(await previewHotelCancellation(reservation.id));
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const { refund } = await cancelHotelReservation(reservation.id);
      setPreview(null);
      toast.show(
        refund.amount
          ? `Booking cancelled. A refund of ${formatMoney(refund.amount, refund.currency ?? reservation.currency)} is on its way.`
          : 'Booking cancelled.',
        'success',
      );
      router.refresh();
    } catch (caught) {
      fail(caught);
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
              {reservation.rooms.length > 1
                ? `All ${reservation.rooms.length} rooms of this booking will be cancelled and released.`
                : 'This room will be cancelled and released.'}{' '}
              This cannot be undone. Choose Cancel to keep your booking.
            </p>
            <p className="mt-3 text-ink">
              Refund:{' '}
              <strong>
                {formatMoney(preview.refundAmount, preview.currency)}
              </strong>{' '}
              ({preview.refundPercent}% of{' '}
              {formatMoney(preview.totalPrice, preview.currency)},{' '}
              {preview.daysBeforeCheckIn} day(s) before check-in)
            </p>
            {preview.refundAmount === 0 && (
              <p className="mt-3">
                Under the hotel&apos;s policy, cancelling now gives no refund.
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
