'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { deleteItinerary } from '@/lib/api/itineraries';
import { revalidatePublic } from '@/lib/revalidate';

/** ITN-05: delete an itinerary, with confirmation. */
export function DeleteItineraryButton({
  id,
  title,
  afterDelete,
}: {
  id: string;
  title: string;
  /** 'refresh' re-reads the list (list page); 'home' leaves the editor. */
  afterDelete: 'refresh' | 'home';
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deleteItinerary(id);
      void revalidatePublic('itinerary', id);
      toast.show(`"${title}" was deleted.`, 'success');
      if (afterDelete === 'home') router.push('/itineraries/mine');
      else router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not reach the server. Please try again.',
      );
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="text-sm text-danger hover:underline"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Delete
      </button>
      <ConfirmDialog
        open={open}
        title={`Delete "${title}"?`}
        confirmLabel="Yes, delete"
        busy={busy}
        onConfirm={confirm}
        onCancel={() => {
          if (!busy) setOpen(false);
        }}
      >
        <p>This removes the itinerary, its days and activities. It cannot be undone.</p>
        {error && (
          <p role="alert" className="mt-3 text-danger">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
