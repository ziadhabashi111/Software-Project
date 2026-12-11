'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { downloadItineraryPdf } from '@/lib/api/hotels';

/** Saves a file the browser already holds. */
function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * ITN-28: download an itinerary as a PDF. Works on the owner's itinerary and on
 * a public one; the backend decides which copy the visitor gets.
 */
export function DownloadItineraryPdfButton({
  itineraryId,
}: {
  itineraryId: string;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { blob } = await downloadItineraryPdf(itineraryId);
      save(blob, `itinerary-${itineraryId}.pdf`);
      toast.show('Your itinerary was downloaded.', 'success');
    } catch (error) {
      toast.show(
        error instanceof Error ? error.message : 'The download failed.',
        'danger',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="secondary" onClick={download} busy={busy}>
      Download as PDF
    </Button>
  );
}
