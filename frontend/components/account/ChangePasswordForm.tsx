'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { changePassword } from '@/lib/api/account';
import { useAuth } from '@/lib/auth';
import { homeForRole } from '@/lib/routes';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

/**
 * ACC-08: change the password (current + new). Also the way out of a temporary
 * password: login sends such users here, and the rest of the API refuses them
 * until it is done. The backend signs out every other device and keeps this one
 * logged in with fresh cookies.
 */
export function ChangePasswordForm() {
  const router = useRouter();
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const forced = user?.mustChangePassword === true;
  const set = (key: keyof typeof EMPTY, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function fail(error: unknown) {
    if (error instanceof ApiRequestError) {
      const fields: Record<string, string> = {};
      for (const item of error.fieldErrors) {
        if (item.messages[0]) fields[item.field] = item.messages[0];
      }
      if (Object.keys(fields).length > 0) setErrors(fields);
      // 429 (too many wrong attempts) and anything else carry their own message.
      else setFormError(error.message);
    } else {
      setFormError(
        'Could not reach the server. Check your connection and try again.',
      );
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    if (form.newPassword !== form.confirm) {
      setErrors({ confirm: 'The two new passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      const me = await refresh();
      toast.show('Your password was changed.', 'success');
      if (forced) {
        router.replace(me ? homeForRole(me.role) : '/');
        return;
      }
      setForm(EMPTY);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6">
      {forced && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-warning/30 bg-warning-bg p-3 text-sm text-ink"
        >
          You are using a temporary password. Choose a new one to continue.
        </p>
      )}
      {formError && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {formError}
        </p>
      )}

      <FormField
        label="Current password"
        htmlFor="currentPassword"
        required
        error={errors.currentPassword}
      >
        <input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          className={fieldInputClassName}
          value={form.currentPassword}
          onChange={(e) => set('currentPassword', e.target.value)}
          aria-invalid={Boolean(errors.currentPassword)}
        />
      </FormField>

      <FormField
        label="New password"
        htmlFor="newPassword"
        required
        hint="At least 8 characters, with a letter and a number."
        error={errors.newPassword}
      >
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          className={fieldInputClassName}
          value={form.newPassword}
          onChange={(e) => set('newPassword', e.target.value)}
          aria-invalid={Boolean(errors.newPassword)}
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
          value={form.confirm}
          onChange={(e) => set('confirm', e.target.value)}
          aria-invalid={Boolean(errors.confirm)}
        />
      </FormField>

      <Button type="submit" busy={busy} className="w-full">
        Change password
      </Button>
    </form>
  );
}
