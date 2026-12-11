'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { updateHotel } from '@/lib/api/hotels';
import {
  HOTEL_LIMITS,
  type ModeratorHotel,
  type UpdateHotelInput,
} from '@/lib/types/hotels';
import {
  errorMessage,
  fieldMessages,
  sectionClassName,
  sectionTitleClassName,
} from './shared';

/** Comma-separated text to a trimmed, de-duplicated list. */
function parseAmenities(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(',')) {
    const value = part.trim();
    if (value) seen.add(value);
  }
  return [...seen];
}

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** HTL-01: the moderator edits their hotel's profile. City and country are set by the admin. */
export function HotelProfileForm({ hotel }: { hotel: ModeratorHotel }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(hotel.name);
  const [address, setAddress] = useState(hotel.address);
  const [description, setDescription] = useState(hotel.description ?? '');
  const [starClass, setStarClass] = useState(String(hotel.starClass));
  const [amenities, setAmenities] = useState(hotel.amenities.join(', '));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function changes(): UpdateHotelInput | string {
    const input: UpdateHotelInput = {};
    const list = parseAmenities(amenities);
    if (name.trim().length < 2) return 'The name needs at least 2 characters.';
    if (address.trim().length < 2) return 'The address needs at least 2 characters.';
    if (list.length > HOTEL_LIMITS.amenities) {
      return `Up to ${HOTEL_LIMITS.amenities} amenities.`;
    }
    if (list.some((a) => a.length > HOTEL_LIMITS.amenityLength)) {
      return `Each amenity is at most ${HOTEL_LIMITS.amenityLength} characters.`;
    }
    if (name.trim() !== hotel.name) input.name = name.trim();
    if (address.trim() !== hotel.address) input.address = address.trim();
    if (description.trim() !== (hotel.description ?? '')) {
      input.description = description.trim();
    }
    if (Number(starClass) !== hotel.starClass) input.starClass = Number(starClass);
    if (!sameList(list, hotel.amenities)) input.amenities = list;
    return input;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setFormError(undefined);
    const input = changes();
    if (typeof input === 'string') {
      setFormError(input);
      return;
    }
    if (Object.keys(input).length === 0) {
      toast.show('Nothing to save: no field was changed.', 'neutral');
      return;
    }
    setBusy(true);
    try {
      await updateHotel(hotel.id, input);
      toast.show('Hotel profile saved.', 'success');
      router.refresh();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="profile-title" className={sectionClassName}>
      <h2 id="profile-title" className={sectionTitleClassName}>
        Profile
      </h2>
      <p className="mb-4 mt-1 text-sm text-ink-muted">
        {hotel.city} · {hotel.country} — the location is set by an administrator.
      </p>
      <form onSubmit={onSubmit} noValidate>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <FormField label="Name" htmlFor="hotel-name" error={errors.name} required>
            <input
              id="hotel-name"
              className={fieldInputClassName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={100}
              autoComplete="organization"
              required
            />
          </FormField>
          <FormField
            label="Star class"
            htmlFor="hotel-stars"
            error={errors.starClass}
            required
          >
            <select
              id="hotel-stars"
              className={fieldInputClassName}
              value={starClass}
              onChange={(e) => setStarClass(e.target.value)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} star{n === 1 ? '' : 's'}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField label="Address" htmlFor="hotel-address" error={errors.address} required>
          <input
            id="hotel-address"
            className={fieldInputClassName}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            maxLength={200}
            autoComplete="street-address"
            required
          />
        </FormField>
        <FormField
          label="Description"
          htmlFor="hotel-description"
          error={errors.description}
          hint={`${description.length}/${HOTEL_LIMITS.descriptionLength} characters`}
        >
          <textarea
            id="hotel-description"
            className={fieldInputClassName}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={HOTEL_LIMITS.descriptionLength}
          />
        </FormField>
        <FormField
          label="Amenities"
          htmlFor="hotel-amenities"
          error={errors.amenities}
          hint="Separate them with commas, for example: wifi, pool, breakfast"
        >
          <input
            id="hotel-amenities"
            className={fieldInputClassName}
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            autoComplete="off"
          />
        </FormField>
        {formError && (
          <p role="alert" className="mb-3 text-sm text-danger">
            {formError}
          </p>
        )}
        <Button type="submit" busy={busy}>
          Save profile
        </Button>
      </form>
    </section>
  );
}