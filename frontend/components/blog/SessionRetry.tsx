'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { api, ApiRequestError } from '@/lib/api';

const GIVE_UP_AFTER_MS = 8000;

/**
 * Shown when the server got a 401 while rendering: the access token expired.
 * `api()` refreshes the session in the browser (the only place it may), then
 * the page renders again. A visitor with no session is sent to login and back.
 */
export function SessionRetry() {
  const router = useRouter();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    api('/auth/me')
      .then(() => {
        if (cancelled) return;
        router.refresh();
        timer = setTimeout(() => setStuck(true), GIVE_UP_AFTER_MS);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (!(error instanceof ApiRequestError && error.status === 401)) {
          setStuck(true);
        }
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
