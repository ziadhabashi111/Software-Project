'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { ApiRequestError } from '@/lib/api';
import { forgotPassword } from '@/lib/api/auth';

/** ACC-07: request a password-reset link. The success message is always the
 *  same so it never reveals whether an email is registered. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldError(undefined);
    try {
      const res = await forgotPassword(email);
      setSent(res.message);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const fe = err.fieldErrors.find((f) => f.field === 'email');
        if (fe?.messages[0]) setFieldError(fe.messages[0]);
        else setError(err.message);
      } else {
        setError('Could not reach the server. Please try again.');
      }
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-6 space-y-4">
        <p role="status" className="rounded-lg border border-border bg-surface-muted p-3 text-sm text-ink">
          {sent}
        </p>
        <Link href="/login" className="text-sm text-brand-700 hover:underline">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6">
      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}
      <FormField
        label="Email"
        htmlFor="email"
        required
        hint="We'll email a reset link if the address belongs to an account."
        error={fieldError}
      >
        <input
          id="email"
          type="email"
          autoComplete="email"
          className={fieldInputClassName}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldError)}
        />
      </FormField>
      <Button type="submit" busy={busy}>
        Send reset link
      </Button>
      <p className="mt-4 text-sm text-ink-muted">
        Remembered it?{' '}
        <Link href="/login" className="text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
