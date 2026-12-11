'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { resetPassword } from '@/lib/api/auth';

/** ACC-07: set a new password using the token from the reset email. */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    if (password !== confirm) {
      setErrors({ confirm: 'The two passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      await resetPassword(token, password);
      toast.show('Password changed. Log in with your new password.', 'success');
      router.replace('/login');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const fields: Record<string, string> = {};
        for (const fe of err.fieldErrors) {
          // The backend reports a bad/expired token on the `token` field.
          if (fe.field === 'token') setFormError(fe.messages[0] ?? err.message);
          else if (fe.field === 'newPassword' && fe.messages[0]) {
            fields.password = fe.messages[0];
          }
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else if (!formError) setFormError(err.message);
      } else {
        setFormError('Could not reach the server. Please try again.');
      }
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="mt-6 space-y-4">
        <p role="alert" className="text-sm text-danger">
          This reset link is missing its token. Request a new link.
        </p>
        <Link
          href="/forgot-password"
          className="text-sm text-brand-700 hover:underline"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6">
      {formError && (
        <div className="mb-4 space-y-2">
          <p role="alert" className="text-sm text-danger">
            {formError}
          </p>
          <Link
            href="/forgot-password"
            className="text-sm text-brand-700 hover:underline"
          >
            Request a new reset link
          </Link>
        </div>
      )}
      <FormField
        label="New password"
        htmlFor="password"
        required
        error={errors.password}
        hint="At least 8 characters, with a letter and a number."
      >
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          className={fieldInputClassName}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
        />
      </FormField>
      <FormField
        label="Confirm new password"
        htmlFor="confirm"
        required
        error={errors.confirm}
      >
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          className={fieldInputClassName}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={Boolean(errors.confirm)}
        />
      </FormField>
      <Button type="submit" busy={busy}>
        Change password
      </Button>
    </form>
  );
}
