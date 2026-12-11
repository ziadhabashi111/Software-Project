'use client';

import { useState } from 'react';
import { errorMessage } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { downloadPassengerCsv } from '@/lib/api/airline';

/**
 * Download the passenger list of a flight as a CSV file (FLT-29). It goes
 * through `apiBlob`, which sends the login cookie and uses the filename the
 * backend chose, then hands the file to the browser.
 */
export function ExportPassengersButton({
  flightId,
  flightNumber,
}: {
  flightId: string;
  flightNumber: string;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { blob, filename } = await downloadPassengerCsv(flightId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      // Across origins (local development) the browser hides the backend's
      // Content-Disposition, so `apiBlob` has no name: fall back to a clear one.
      link.download =
        filename === 'download' ? `${flightNumber}-passengers.csv` : filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.show(errorMessage(error), 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="secondary" busy={busy} onClick={() => void download()}>
      Export passengers (CSV)
    </Button>
  );
}
