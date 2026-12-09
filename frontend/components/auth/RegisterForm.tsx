'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { login as loginUser, register as registerUser } from '@/lib/api/auth';
import { useAuth } from '@/lib/auth';
import { homeForRole } from '@/lib/routes';

interface Fields {
  name: string;
  email: string;
  password: string;
  consent: boolean;
}

/** Registration form (ACC-01). On success it logs the new user straight in. */
export function RegisterForm() {
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();
  const [form, setForm] = useState<Fields>({
    name: '',
    email: '',
    password: '',
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleError(err: unknown) {
    if (err instanceof ApiRequestError) {
      if (err.status === 409) {
        setErrors({ email: 'That email is already registered.' });
        return;
      }
      const fieldErrors: Record<string, string> = {};
      for (const fe of err.fieldErrors) {
        if (fe.messages[0]) fieldErrors[fe.field] = fe.messages[0];
      }
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setFormError(err.message);
    } else {
      setFormError(
        'Could not reach the server. Check your connection and try again.',
      );
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      await registerUser(form);
      const { user, mustChangePassword } = await loginUser({
        email: form.email,
        password: form.password,
      });
      await refresh();
      toast.show(
        'Account created. Check your inbox for a link to verify your email.',
        'success',
      );
      router.replace(
        mustChangePassword ? '/account/change-password' : homeForRole(user.role),
      );
    } catch (err) {
      handleError(err);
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

      <FormField label="Full name" htmlFor="name" required error={errors.name}>
        <input
          id="name"
          type="text"
          autoComplete="name"
          className={fieldInputClassName}
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          aria-invalid={Boolean(errors.name)}
        />
      </FormField>

      <FormField label="Email" htmlFor="email" required error={errors.email}>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className={fieldInputClassName}
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          aria-invalid={Boolean(errors.email)}
        />
      </FormField>

      <FormField
        label="Password"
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
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          aria-invalid={Boolean(errors.password)}
        />
      </FormField>

      <div className="mb-4">
        <label htmlFor="consent" className="flex items-start gap-2 text-sm text-ink">
          <input
            id="consent"
            type="checkbox"
            className="mt-0.5"
            checked={form.consent}
            onChange={(e) => set('consent', e.target.checked)}
            aria-invalid={Boolean(errors.consent)}
          />
          <span>I accept the terms of service and privacy policy.</span>
        </label>
        {errors.consent && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {errors.consent}
          </p>
        )}
      </div>

      <Button type="submit" busy={busy} className="w-full">
        Create account
      </Button>
    </form>
  );
}
