'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { ApiRequestError } from '@/lib/api';
import { renewSession } from '@/lib/api/flight-bookings';

const GIVE_UP_AFTER_MS = 8000;

/**
 * Shown when the server got a 401 while rendering: that means the access
 * token expired, not that the user logged out. The session is refreshed in
 * the browser (the only place it may be), then the page is rendered again.
 * A visitor with no session is sent to login by `api()` and comes back here.
 */
export function SessionRefresh() {
  const router = useRouter();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    renewSession()
      .then(() => {
        if (cancelled) return;
        router.refresh();
        // Still here after the re-render: stop waiting and offer a retry.
        timer = setTimeout(() => setStuck(true), GIVE_UP_AFTER_MS);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const loggedOut =
          error instanceof ApiRequestError && error.status === 401;
        if (!loggedOut) setStuck(true);
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [router]);

  if (stuck) {
    return (
      <ErrorState
        message="We could not load this page."
        onRetry={() => window.location.reload()}
      />
    );
  }
  return <Loading label="Checking your session…" />;
}
