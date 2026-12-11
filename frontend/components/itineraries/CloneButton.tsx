'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage } from '@/components/blog/errors';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cloneItinerary } from '@/lib/api/public-itineraries';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/routes';

/**
 * ITN-21: copy a public itinerary into a new private one of mine (days,
 * activities and budget; the original author is credited). A client island on
 * the static itinerary page. Guests log in first and come back (ACC-10); only
 * travellers plan itineraries, so other roles do not see the button.
 */
export function CloneButton({ itineraryId }: { itineraryId: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (loading) return null;
  if (user && user.role !== 'user') return null;

  async function onClone() {
    if (!user) {
      router.push(loginHref(pathname));
      return;
    }
    setBusy(true);
    try {
      const copy = await cloneItinerary(itineraryId);
      toast.show('Copied to your itineraries. The copy is private.', 'success');
      router.push(`/itineraries/mine/${copy.id}`);
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
      setBusy(false);
    }
  }

  return (
    <Button onClick={onClone} busy={busy}>
      {user ? 'Copy to my itineraries' : 'Log in to copy'}
    </Button>
  );
}
