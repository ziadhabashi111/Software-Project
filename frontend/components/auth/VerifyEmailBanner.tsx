'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/auth';
import { ResendVerificationButton } from './ResendVerificationButton';

/**
 * ACC-02: shown under the nav to a logged-in traveller whose email is not
 * verified yet. Booking is blocked until then, so say why and offer the fix:
 * resend the link, or re-check after verifying elsewhere (for example on a phone).
 */
export function VerifyEmailBanner() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const [checking, setChecking] = useState(false);

  if (!user || user.role !== 'user' || user.emailVerified) return null;
  // The verify page says it all itself.
  if (pathname.startsWith('/verify-email')) return null;

  async function check() {
    setChecking(true);
    const me = await refresh();
    setChecking(false);
    if (me && !me.emailVerified) {
      toast.show('Not verified yet. Open the link in your email first.', 'warning');
    }
  }

  return (
    <div role="status" className="border-b border-warning/30 bg-warning-bg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm text-ink">
        <p>
          Verify your email to book flights and hotels. We sent a link to{' '}
          <strong>{user.email}</strong>.
        </p>
        <div className="flex flex-wrap gap-2">
          <ResendVerificationButton>Resend link</ResendVerificationButton>
          <Button variant="ghost" busy={checking} onClick={check}>
            I have verified
          </Button>
        </div>
      </div>
    </div>
  );
}
