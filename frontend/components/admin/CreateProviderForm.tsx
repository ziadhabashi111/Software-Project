'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { buttonClassName } from '@/components/ui/button-styles';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { createAirline, createHotel } from '@/lib/api/admin-providers';
import type { ProviderType } from '@/lib/types/admin';
import type { CreatedProvider } from '@/lib/types/admin-providers';
import type { City, Country } from '@/lib/types/hotels';

const EMPTY = {
  name: '',
  code: '',
  address: '',
  country: '',
  city: '',
  starClass: '3',
  description: '',
  amenities: '',
};
type Field = keyof typeof EMPTY;

/**
 * FLT-01, HTL-01: an admin creates an airline or a hotel profile. The API has
 * no provider list, so after saving the form shows the new id and links to the
 * moderator form with it filled in (ACC-13). City and country come from the
 * official lists (GEN-12); the backend still validates every field.
 */
export function CreateProviderForm({
  cities,
  countries,
  initialType,
}: {
  cities: City[];
  countries: Country[];
  initialType: ProviderType;
}) {
  const toast = useToast();
  const [type, setType] = useState<ProviderType>(initialType);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<
    (CreatedProvider & { type: ProviderType }) | null
  >(null);

  const set = (key: Field, value: string) => {
    setForm((f) => ({
      ...f,
      [key]: value,
      // A city belongs to one country: picking another country clears it.
      ...(key === 'country' ? { city: '' } : {}),
    }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const countryCities = cities.filter((c) => c.countryCode === form.country);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      const result =
        type === 'airline'
          ? await createAirline({ name: form.name.trim(), code: form.code.trim() })
          : await createHotel({
              name: form.name.trim(),
              address: form.address.trim(),
              country: form.country,
              city: form.city,
              starClass: Number(form.starClass),
              ...(form.description.trim()
                ? { description: form.description.trim() }
                : {}),
              ...(form.amenities.trim()
                ? {
                    amenities: [
                      ...new Set(
                        form.amenities
                          .split(',')
                          .map((a) => a.trim())
                          .filter(Boolean),
                      ),
                    ],
                  }
                : {}),
            });
      toast.show(`${result.name} was created.`, 'success');
      setCreated({ ...result, type });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fields: Partial<Record<Field, string>> = {};
        for (const item of error.fieldErrors) {
          const key = item.field.split('.')[0] as Field;
          if (key in EMPTY && item.messages[0] && !fields[key]) {
            fields[key] = item.messages[0];
          }
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else if (error.status === 409 && type === 'airline') {
          setErrors({ code: error.message });
        } else setFormError(error.message);
      } else {
        setFormError('Could not reach the server. Check your connection and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const role = created.type === 'airline' ? 'airline_moderator' : 'hotel_moderator';
    return (
      <div className="mt-6 rounded-lg border border-border bg-surface p-4 text-sm text-ink">
        <p className="font-medium">
          {created.type === 'airline' ? 'Airline' : 'Hotel'} {created.name} was created.
        </p>
        <p className="mt-1 text-ink-muted">
          Next, create its moderator. They are linked to it by this id:
        </p>
        <label htmlFor="created-id" className="mt-3 block font-medium">
          {created.type === 'airline' ? 'Airline' : 'Hotel'} id
        </label>
        <input
          id="created-id"
          readOnly
          value={created.id}
          onFocus={(e) => e.currentTarget.select()}
          className={`${fieldInputClassName} mt-1 font-mono`}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href={`/admin/accounts/new?role=${role}&providerId=${created.id}`}
            className={buttonClassName()}
          >
            Create its moderator
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setCreated(null);
              setForm(EMPTY);
            }}
          >
            Create another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6">
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-medium text-ink">Provider type</legend>
        <div className="flex gap-4 text-sm text-ink">
          {(['hotel', 'airline'] as const).map((t) => (
            <label key={t} className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                value={t}
                checked={type === t}
                onChange={() => {
                  setType(t);
                  setErrors({});
                  setFormError(null);
                }}
              />
              {t === 'hotel' ? 'Hotel' : 'Airline'}
            </label>
          ))}
        </div>
      </fieldset>

      {formError && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {formError}
        </p>
      )}

      <FormField label="Name" htmlFor="name" required error={errors.name}>
        <input
          id="name"
          type="text"
          maxLength={100}
          className={fieldInputClassName}
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          aria-invalid={Boolean(errors.name)}
        />
      </FormField>

      {type === 'airline' ? (
        <FormField
          label="Airline code"
          htmlFor="code"
          required
          error={errors.code}
          hint="2 to 3 letters or digits, such as MS or A3. Must be unique."
        >
          <input
            id="code"
            type="text"
            maxLength={3}
            autoCapitalize="characters"
            className={`${fieldInputClassName} uppercase`}
            value={form.code}
            onChange={(e) => set('code', e.target.value)}
            aria-invalid={Boolean(errors.code)}
          />
        </FormField>
      ) : (
        <>
          <FormField label="Address" htmlFor="address" required error={errors.address}>
            <input
              id="address"
              type="text"
              maxLength={200}
              className={fieldInputClassName}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              aria-invalid={Boolean(errors.address)}
            />
          </FormField>
          <FormField label="Country" htmlFor="country" required error={errors.country}>
            <select
              id="country"
              className={fieldInputClassName}
              value={form.country}
              onChange={(e) => set('country', e.target.value)}
              aria-invalid={Boolean(errors.country)}
            >
              <option value="">Choose a country</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="City" htmlFor="city" required error={errors.city}>
            <select
              id="city"
              className={fieldInputClassName}
              value={form.city}
              disabled={!form.country}
              onChange={(e) => set('city', e.target.value)}
              aria-invalid={Boolean(errors.city)}
            >
              <option value="">
                {form.country ? 'Choose a city' : 'Choose a country first'}
              </option>
              {countryCities.map((c) => (
                <option key={c.cityId} value={c.cityId}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Star class" htmlFor="starClass" required error={errors.starClass}>
            <select
              id="starClass"
              className={fieldInputClassName}
              value={form.starClass}
              onChange={(e) => set('starClass', e.target.value)}
              aria-invalid={Boolean(errors.starClass)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} star{n === 1 ? '' : 's'}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Description"
            htmlFor="description"
            error={errors.description}
            hint="Optional, up to 2000 characters. The moderator can change it later."
          >
            <textarea
              id="description"
              rows={3}
              maxLength={2000}
              className={fieldInputClassName}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              aria-invalid={Boolean(errors.description)}
            />
          </FormField>
          <FormField
            label="Amenities"
            htmlFor="amenities"
            error={errors.amenities}
            hint="Optional. Separate with commas, for example: wifi, pool, breakfast."
          >
            <input
              id="amenities"
              type="text"
              className={fieldInputClassName}
              value={form.amenities}
              onChange={(e) => set('amenities', e.target.value)}
              aria-invalid={Boolean(errors.amenities)}
            />
          </FormField>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" busy={busy}>
          Create {type === 'hotel' ? 'hotel' : 'airline'}
        </Button>
        <Link href="/admin/accounts" className="text-sm text-brand-700 hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
