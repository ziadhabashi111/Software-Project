'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  addFavourite,
  getFavouriteState,
  removeFavourite,
} from '@/lib/api/favourites';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/routes';
import type { FavouriteType } from '@/lib/types/favourites';
import { favouriteErrorMessage } from './messages';

/**
 * BON-02: save or unsave a hotel or a public itinerary. A client island, so
 * it can sit on an ISR page (the public itinerary) without making it
 * dynamic: it reads the viewer and the saved state after mount. A guest gets
 * a link to log in and come back (ACC-10); other roles see nothing, since
 * only travellers have favourites (the backend enforces it either way).
 *
 * Mount it as `<FavouriteButton type="hotel" id={hotel.id} />` or
 * `<FavouriteButton type="itinerary" id={itinerary.id} />`.
 */
export function FavouriteButton({
  type,
  id,
}: {
  type: FavouriteType;
  id: string;
}) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const toast = useToast();
  /** null until the saved state is known. */
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const isTraveller = user?.role === 'user';

  useEffect(() => {
    if (!isTraveller) return;
    let cancelled = false;
    getFavouriteState(type, id)
      .then((state) => {
        if (!cancelled) setSaved(state.saved);
      })
      .catch(() => {
        // Unknown: show "Save"; saving again answers ALREADY_FAVOURITE if it was.
        if (!cancelled) setSaved(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isTraveller, type, id]);

  if (loading) {
    return (
      <Button variant="secondary" disabled>
        Save to favourites
      </Button>
    );
  }
  if (!user) {
    return (
      <Link
        href={loginHref(pathname)}
        className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
      >
        Log in to save to favourites
      </Link>
    );
  }
  if (!isTraveller) return null;

  async function toggle() {
    setBusy(true);
    try {
      if (saved) {
        await removeFavourite(type, id);
        setSaved(false);
        toast.show('Removed from your favourites.', 'success');
      } else {
        await addFavourite(type, id);
        setSaved(true);
        toast.show('Saved to your favourites.', 'success');
      }
    } catch (error) {
      const code = error instanceof ApiRequestError ? error.code : undefined;
      if (code === 'ALREADY_FAVOURITE') {
        setSaved(true);
      } else if (
        saved &&
        error instanceof ApiRequestError &&
        error.status === 404
      ) {
        // Already gone (removed in another tab): the outcome the user wanted.
        setSaved(false);
      } else {
        toast.show(favouriteErrorMessage(error, type), 'danger');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant={saved ? 'primary' : 'secondary'}
      aria-pressed={saved ?? false}
      busy={busy}
      disabled={saved === null}
      onClick={toggle}
    >
      {saved ? 'Saved to favourites' : 'Save to favourites'}
    </Button>
  );
}
