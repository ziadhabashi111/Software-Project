'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { deactivateAccount } from '@/lib/api/account';
import { useAuth } from '@/lib/auth';

/**
 * ACC-12: a registered user can deactivate their own account after confirming.
 * The backend refuses while a Confirmed booking is still ahead
 * (409 `UPCOMING_BOOKINGS`) and signs the user out everywhere on success.
 * Admins and moderators cannot do this, so they are not shown the section.
 */
export function DeactivateAccount() {
  const router = useRouter();
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deactivated = useRef(false);

  // The cookies are gone after deactivating, but the page's login guard must not
  // see a missing user while we are still on it (it would send them to login).
  // So the session is cleared only once this page has been left.
  useEffect(
    () => () => {
      if (deactivated.current) void refresh();
    },
    [refresh],
  );

  if (!user || user.role !== 'user') return null;

  function close() {
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deactivateAccount();
      deactivated.current = true;
      setOpen(false);
      toast.show('Your account was deactivated.', 'success');
      router.replace('/');
    } catch (caught) {
      setError(
        caught instanceof ApiRequestError
          ? caught.message
          : 'Could not reach the server. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="deactivate-title"
      className="mt-10 rounded-lg border border-danger/30 p-4"
    >
      <h2 id="deactivate-title" className="text-lg font-semibold text-ink">
        Deactivate account
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        You will be signed out everywhere and will not be able to log in again.
        Your posts and public itineraries are hidden, and your comments and
        reviews show as &quot;Deleted user&quot;. You cannot deactivate while
        you have an upcoming confirmed booking.
      </p>
      <div className="mt-4">
        <Button variant="danger" onClick={() => setOpen(true)}>
          Deactivate my account
        </Button>
      </div>

      <ConfirmDialog
        open={open}
        title="Deactivate your account?"
        confirmLabel="Yes, deactivate"
        busy={busy}
        onConfirm={confirm}
        onCancel={close}
      >
        <p>This cannot be undone from here. You will be signed out now.</p>
        {error && (
          <p role="alert" className="mt-3 text-danger">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
