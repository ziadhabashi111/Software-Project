'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { ApiRequestError } from '@/lib/api';
import { login as loginUser } from '@/lib/api/auth';
import { useAuth } from '@/lib/auth';
import { homeForRole } from '@/lib/routes';

/** Only allow an in-app return path (ACC-10); never an off-site redirect. */
function safeNext(next: string | undefined): string | null {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return null;
}

/** Login form (ACC-04/05). Sends the user to `next`, their role home, or the
 *  forced password-change page. */
export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      const { user, mustChangePassword } = await loginUser(form);
      await refresh();
      if (mustChangePassword) {
        router.replace('/account/change-password');
        return;
      }
      router.replace(safeNext(next) ?? homeForRole(user.role));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const fieldErrors: Record<string, string> = {};
        for (const fe of err.fieldErrors) {
          if (fe.messages[0]) fieldErrors[fe.field] = fe.messages[0];
        }
        if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
        // 401 (generic), 403 (suspended) and 429 (locked 15 min) carry a
        // friendly message from the backend — show it as it is.
        else setFormError(err.message);
      } else {
        setFormError(
          'Could not reach the server. Check your connection and try again.',
        );
      }
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6">
      {formError && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {formError}
        </p>
      )}

      <FormField label="Email" htmlFor="email" required error={errors.email}>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className={fieldInputClassName}
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          aria-invalid={Boolean(errors.email)}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="password"
        required
        error={errors.password}
      >
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={fieldInputClassName}
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          aria-invalid={Boolean(errors.password)}
        />
      </FormField>

      <Button type="submit" busy={busy} className="w-full">
        Log in
      </Button>
    </form>
  );
}
