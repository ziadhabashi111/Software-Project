'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { removeFavourite } from '@/lib/api/favourites';
import type { FavouriteType } from '@/lib/types/favourites';
import { favouriteErrorMessage } from './messages';

/** BON-02: remove one item from my favourites list, after confirming (GEN-03). */
export function RemoveFavourite({
  type,
  id,
  name,
}: {
  type: FavouriteType;
  id: string;
  name: string;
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
      await removeFavourite(type, id);
      toast.show(`${name} was removed from your favourites.`, 'success');
      setOpen(false);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 404) {
        // Already removed (another tab): just show the fresh list.
        setOpen(false);
        router.refresh();
      } else {
        setError(favouriteErrorMessage(caught, type));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setOpen(true)}
        aria-label={`Remove ${name} from favourites`}
      >
        Remove
      </Button>
      <ConfirmDialog
        open={open}
        title="Remove from favourites?"
        confirmLabel="Remove"
        busy={busy}
        onConfirm={confirm}
        onCancel={() => {
          setOpen(false);
          setError(null);
        }}
      >
        <p>
          {name} will be removed from your favourites. You can save it again
          from its page.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-danger">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
