'use client';

import { useState } from 'react';
import { Button, type ButtonProps } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { resendVerification } from '@/lib/api/auth';

/**
 * ACC-02: asks the backend to email a fresh verification link to the logged-in
 * user. The new link replaces the older one. A guest is sent to login by `api()`.
 */
export function ResendVerificationButton({
  variant = 'secondary',
  children = 'Resend link',
}: Pick<ButtonProps, 'variant' | 'children'>) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    try {
      const { message } = await resendVerification();
      toast.show(message, 'success');
    } catch (error) {
      toast.show(
        error instanceof ApiRequestError
          ? error.message
          : 'Could not reach the server. Check your connection and try again.',
        'danger',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant={variant} busy={busy} onClick={resend}>
      {children}
    </Button>
  );
}
