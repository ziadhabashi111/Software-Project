'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { listCurrencies, updateProfile } from '@/lib/api/account';
import { useAuth } from '@/lib/auth';
import type { Currency } from '@/lib/types/account';
import type { CurrentUser } from '@/lib/types/common';

type Currencies =
  | { status: 'loading' }
  | { status: 'ready'; items: Currency[] }
  | { status: 'error' };

/**
 * ACC-09: edit name, phone number and preferred currency. Everything is saved
 * together or not at all (the backend validates every field first). The email
 * and the role cannot be changed here.
 */
export function ProfileForm() {
  const { user } = useAuth();
  const [currencies, setCurrencies] = useState<Currencies>({
    status: 'loading',
  });

  const load = useCallback(() => {
    setCurrencies({ status: 'loading' });
    listCurrencies()
      .then((items) => setCurrencies({ status: 'ready', items }))
      .catch(() => setCurrencies({ status: 'error' }));
  }, []);

  useEffect(load, [load]);

  if (!user || currencies.status === 'loading') {
    return <Loading label="Loading your profile…" />;
  }
  if (currencies.status === 'error') {
    return (
      <ErrorState
        message="We could not load the list of currencies."
        onRetry={load}
      />
    );
  }
  return <Fields user={user} currencies={currencies.items} />;
}

function Fields({
  user,
  currencies,
}: {
  user: CurrentUser;
  currencies: Currency[];
}) {
  const toast = useToast();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone ?? '',
    preferredCurrency: user.preferredCurrency ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Keep a saved currency selectable even if the list no longer has it.
  const codes = currencies.map((c) => c.code);
  if (form.preferredCurrency && !codes.includes(form.preferredCurrency)) {
    codes.push(form.preferredCurrency);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      await updateProfile({
        name: form.name.trim(),
        // An empty box clears the number.
        phone: form.phone.trim() === '' ? null : form.phone.trim(),
        ...(form.preferredCurrency
          ? { preferredCurrency: form.preferredCurrency }
          : {}),
      });
      await refresh();
      toast.show('Your profile was saved.', 'success');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fields: Record<string, string> = {};
        for (const item of error.fieldErrors) {
          if (item.messages[0]) fields[item.field] = item.messages[0];
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setFormError(error.message);
      } else {
        setFormError(
          'Could not reach the server. Check your connection and try again.',
        );
      }
    } finally {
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

      <FormField label="Email" htmlFor="email" hint="Your email cannot be changed.">
        <input
          id="email"
          type="email"
          className={fieldInputClassName}
          value={user.email}
          readOnly
          disabled
        />
      </FormField>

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

      <FormField
        label="Phone number"
        htmlFor="phone"
        hint="Optional. Leave it empty to remove it."
        error={errors.phone}
      >
        <input
          id="phone"
          type="tel"
          autoComplete="tel"
          className={fieldInputClassName}
          value={form.phone}
          onChange={(e) => set('phone', e.target.value)}
          aria-invalid={Boolean(errors.phone)}
        />
      </FormField>

      <FormField
        label="Preferred currency"
        htmlFor="preferredCurrency"
        error={errors.preferredCurrency}
      >
        <select
          id="preferredCurrency"
          className={fieldInputClassName}
          value={form.preferredCurrency}
          onChange={(e) => set('preferredCurrency', e.target.value)}
          aria-invalid={Boolean(errors.preferredCurrency)}
        >
          {!form.preferredCurrency && <option value="">Choose a currency</option>}
          {codes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </FormField>

      <Button type="submit" busy={busy}>
        Save changes
      </Button>
    </form>
  );
}
