'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { cancelFlight } from '@/lib/api/airline';

/**
 * Cancel a flight (FLT-06). Destructive, so it asks first and says exactly
 * what happens: every confirmed booking is cancelled and refunded in full,
 * pending seat holds are released and passengers are notified. The booking
 * module does the refunds; if one fails the flight stays cancelled and
 * sending the request again finishes the rest.
 */
export function CancelFlightButton({
  flightId,
  flightNumber,
}: {
  flightId: string;
  flightNumber: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const result = await cancelFlight(flightId);
      toast.show(
        `Flight cancelled. ${result.cancelledBookings} booking${result.cancelledBookings === 1 ? '' : 's'} refunded, ${result.notifiedPassengers} traveller${result.notifiedPassengers === 1 ? '' : 's'} notified.`,
        'success',
      );
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.show(errorMessage(error), 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Cancel this flight
      </Button>
      <ConfirmDialog
        open={open}
        title={`Cancel flight ${flightNumber}?`}
        confirmLabel="Cancel the flight"
        busy={busy}
        onConfirm={() => void confirm()}
        onCancel={() => setOpen(false)}
      >
        The flight disappears from search. Every confirmed booking is cancelled
        and refunded in full, seats on unpaid bookings are released and the
        travellers are notified. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
