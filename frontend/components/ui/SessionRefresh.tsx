'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiRequestError, api } from '@/lib/api';
import { ErrorState } from './ErrorState';
import { Loading } from './Loading';

const GIVE_UP_AFTER_MS = 8000;

/**
 * What a server-rendered page shows when the server got a 401 (shell, 3.3).
 * That means the access token expired, not that the user logged out. The session
 * is refreshed in the browser (the only place it may be, and `api()` does it
 * through its single shared refresh), then the page is rendered again. A visitor
 * who really has no session is sent to login by `api()`.
 */
export function SessionRefresh() {
  const router = useRouter();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Any call through `api()` refreshes once on a 401 and retries it.
    api('/auth/me')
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
