'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { createModerator, lookupProvider } from '@/lib/api/admin';
import { roleLabel } from '@/lib/format';
import type {
  CreateModeratorRequest,
  ProviderSummary,
  ProviderType,
} from '@/lib/types/admin';

type ModeratorRole = CreateModeratorRequest['role'];
type Lookup =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; provider: ProviderSummary }
  | { status: 'missing' };

const ID_PATTERN = /^[a-f0-9]{24}$/i;
const typeOf = (role: ModeratorRole): ProviderType =>
  role === 'airline_moderator' ? 'airline' : 'hotel';

/**
 * ACC-13: create an airline or hotel moderator linked to exactly one existing
 * provider, with a temporary password the admin hands over. The moderator must
 * change it at first login. There is no list of providers in the API, so the
 * admin pastes the provider's id and the form shows its name before saving.
 */
export function CreateModeratorForm({
  initialRole = 'hotel_moderator',
  initialProviderId = '',
}: {
  /** From `/admin/providers/new`, which links here after creating a provider. */
  initialRole?: ModeratorRole;
  initialProviderId?: string;
} = {}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: initialRole,
    providerId: initialProviderId,
    temporaryPassword: '',
  });
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    // An edited field no longer has the error the server gave for its old value.
    setErrors((current) => {
      if (!(key in current)) return current;
      return Object.fromEntries(
        Object.entries(current).filter(([field]) => field !== key),
      );
    });
  };
  const kind = typeOf(form.role);

  async function check(role: ModeratorRole, id: string) {
    const trimmed = id.trim();
    if (!ID_PATTERN.test(trimmed)) {
      setLookup({ status: 'idle' });
      return;
    }
    setLookup({ status: 'loading' });
    try {
      const provider = await lookupProvider(typeOf(role), trimmed);
      setLookup({ status: 'found', provider });
    } catch {
      setLookup({ status: 'missing' });
    }
  }

  // A provider id passed in the link is looked up once, so its name shows.
  useEffect(() => {
    if (initialProviderId) void check(initialRole, initialProviderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on first render
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      await createModerator({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        providerId: form.providerId.trim(),
        temporaryPassword: form.temporaryPassword,
      });
      toast.show(
        `${form.name.trim()} was created. Give them the temporary password.`,
        'success',
      );
      router.push(`/admin/accounts?role=${form.role}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fields: Record<string, string> = {};
        for (const item of error.fieldErrors) {
          if (item.messages[0]) fields[item.field] = item.messages[0];
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else if (error.status === 409) setErrors({ email: error.message });
        else setFormError(error.message);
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

      <FormField label="Full name" htmlFor="name" required error={errors.name}>
        <input
          id="name"
          type="text"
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
          autoComplete="off"
          className={fieldInputClassName}
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          aria-invalid={Boolean(errors.email)}
        />
      </FormField>

      <FormField label="Role" htmlFor="role" required error={errors.role}>
        <select
          id="role"
          className={fieldInputClassName}
          value={form.role}
          onChange={(e) => {
            const role = e.target.value as ModeratorRole;
            set('role', role);
            void check(role, form.providerId);
          }}
        >
          <option value="hotel_moderator">{roleLabel('hotel_moderator')}</option>
          <option value="airline_moderator">
            {roleLabel('airline_moderator')}
          </option>
        </select>
      </FormField>

      <FormField
        label={`${kind === 'airline' ? 'Airline' : 'Hotel'} id`}
        htmlFor="providerId"
        required
        hint="The id returned when the airline or hotel was created."
        error={errors.providerId}
      >
        <input
          id="providerId"
          type="text"
          autoComplete="off"
          className={fieldInputClassName}
          value={form.providerId}
          onChange={(e) => {
            set('providerId', e.target.value);
            setLookup({ status: 'idle' });
          }}
          onBlur={() => void check(form.role, form.providerId)}
          aria-invalid={Boolean(errors.providerId)}
        />
        <p className="mt-1 text-xs" role="status">
          {lookup.status === 'loading' && (
            <span className="text-ink-muted">Looking it up…</span>
          )}
          {lookup.status === 'found' && (
            <span className="text-success">
              Linked to {lookup.provider.name}
              {lookup.provider.isActive ? '' : ' (deactivated)'}
            </span>
          )}
          {lookup.status === 'missing' && (
            <span className="text-danger">
              No {kind} found with this id.
            </span>
          )}
        </p>
      </FormField>

      <FormField
        label="Temporary password"
        htmlFor="temporaryPassword"
        required
        hint="At least 8 characters, with a letter and a number. The moderator must change it at first login."
        error={errors.temporaryPassword}
      >
        <input
          id="temporaryPassword"
          type="text"
          autoComplete="off"
          className={fieldInputClassName}
          value={form.temporaryPassword}
          onChange={(e) => set('temporaryPassword', e.target.value)}
          aria-invalid={Boolean(errors.temporaryPassword)}
        />
      </FormField>

      <div className="flex items-center gap-4">
        <Button type="submit" busy={busy}>
          Create moderator
        </Button>
        <Link
          href="/admin/accounts"
          className="text-sm text-brand-700 hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
