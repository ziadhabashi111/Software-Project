'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { verifyEmail } from '@/lib/api/auth';
import { useAuth } from '@/lib/auth';
import { ResendVerificationButton } from './ResendVerificationButton';

type State =
  | { status: 'loading' }
  | { status: 'verified' }
  | { status: 'rejected' } // the link is invalid, expired or already used (400)
  | { status: 'error'; message: string };

const linkClassName = 'text-brand-700 hover:underline';

/**
 * ACC-02: the page the emailed link opens. It uses the token once, then
 * refreshes the auth context so the booking forms know the user is verified.
 */
export function VerifyEmail({ token }: { token?: string }) {
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [state, setState] = useState<State>(
    token ? { status: 'loading' } : { status: 'rejected' },
  );
  // The link works once. React runs effects twice in development, which would
  // spend the token on the first run and fail on the second: guard it.
  const started = useRef(false);

  const run = useCallback(
    async (value: string) => {
      setState({ status: 'loading' });
      try {
        await verifyEmail(value);
        await refresh();
        toast.show('Your email address is verified.', 'success');
        setState({ status: 'verified' });
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 400) {
          // Maybe they already verified: re-read the user before judging.
          await refresh();
          setState({ status: 'rejected' });
        } else {
          setState({
            status: 'error',
            message:
              error instanceof ApiRequestError
                ? error.message
                : 'Could not reach the server. Check your connection and try again.',
          });
        }
      }
    },
    [refresh, toast],
  );

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void run(token);
  }, [token, run]);

  if (state.status === 'loading') {
    return <Loading label="Verifying your email…" />;
  }

  if (state.status === 'error') {
    return (
      <ErrorState
        title="We could not verify your email"
        message={state.message}
        onRetry={token ? () => void run(token) : undefined}
      />
    );
  }

  if (state.status === 'verified' || user?.emailVerified) {
    return (
      <div
        role="status"
        className="rounded-lg border border-success/30 bg-success-bg p-6"
      >
        <p className="font-medium text-success">
          {state.status === 'verified'
            ? 'Your email address is verified.'
            : 'Your email address is already verified.'}
        </p>
        <p className="mt-1 text-sm text-ink">
          You can now book flights and hotels.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/flights">
            <Button>Search flights</Button>
          </Link>
          <Link href="/hotels">
            <Button variant="secondary">Search hotels</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger-bg p-6"
    >
      <p className="font-medium text-danger">This verification link did not work</p>
      <p className="mt-1 text-sm text-ink">
        It may have expired (links last 24 hours) or already been used.
        {user
          ? ' We can send you a new one.'
          : ' Log in and we can send you a new one.'}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {user ? (
          <ResendVerificationButton variant="primary">
            Send me a new link
          </ResendVerificationButton>
        ) : (
          <Link href="/login" className={linkClassName}>
            Log in
          </Link>
        )}
      </div>
    </div>
  );
}
