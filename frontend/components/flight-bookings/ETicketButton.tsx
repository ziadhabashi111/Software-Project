'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { downloadFlightETicket } from '@/lib/api/flight-bookings';
import { errorMessage } from './api-error';

/** Saves a file the browser already holds. */
function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** FLT-23: download the e-ticket PDF of a Confirmed or Completed booking. */
export function ETicketButton({
  bookingId,
  reference,
}: {
  bookingId: string;
  reference: string | null;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { blob } = await downloadFlightETicket(bookingId);
      save(blob, `e-ticket-${reference ?? bookingId}.pdf`);
      toast.show('Your e-ticket was downloaded.', 'success');
    } catch (caught) {
      toast.show(errorMessage(caught), 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="secondary" onClick={download} busy={busy}>
      Download e-ticket (PDF)
    </Button>
  );
}
