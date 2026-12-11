'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { addCabin, updateCabin } from '@/lib/api/airline';
import { formatMoney } from '@/lib/format';
import { CABIN_CLASSES, type CabinClass } from '@/lib/types/flight-bookings';
import type { FlightCabin } from '@/lib/types/flights';

function CabinForm({
  flightId,
  cabin,
  freeClasses,
  onDone,
}: {
  flightId: string;
  cabin?: FlightCabin;
  freeClasses: CabinClass[];
  onDone: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [cabinClass, setCabinClass] = useState<CabinClass>(
    cabin?.cabinClass ?? freeClasses[0] ?? 'Economy',
  );
  const [seats, setSeats] = useState(cabin ? String(cabin.totalSeats) : '');
  const [price, setPrice] = useState(cabin ? String(cabin.price) : '');
  const [freeBags, setFreeBags] = useState(cabin ? String(cabin.freeBags) : '1');
  const [weight, setWeight] = useState(cabin ? String(cabin.maxBagWeightKg) : '23');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const input = {
      seats: Number(seats),
      price: Number(price),
      freeBags: Number(freeBags),
      maxBagWeightKg: Number(weight),
    };
    const problems: Record<string, string> = {};
    if (!Number.isInteger(input.seats) || input.seats < 1) problems.seats = 'Enter a whole number of seats, 1 or more.';
    if (!(input.price > 0)) problems.price = 'Enter a price above 0.';
    if (!Number.isInteger(input.freeBags) || input.freeBags < 0) problems.freeBags = 'Enter 0 or more free bags.';
    if (!(input.maxBagWeightKg > 0)) problems.maxBagWeightKg = 'Enter a weight above 0 kg.';
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setBusy(true);
    setFormError('');
    try {
      if (cabin) await updateCabin(flightId, cabin.id, input);
      else await addCabin(flightId, { cabinClass, ...input });
      toast.show(cabin ? 'Cabin updated.' : 'Cabin added.', 'success');
      router.refresh();
      onDone();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      // For example SEATS_BELOW_BOOKED: the message says how many seats are taken.
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const id = (name: string) => `cabin-${cabin?.id ?? 'new'}-${name}`;
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface-muted p-4"
      aria-label={cabin ? `Edit ${cabin.cabinClass} cabin` : 'Add a cabin'}
    >
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-5">
        <FormField label="Cabin" htmlFor={id('class')} required error={errors.cabinClass}>
          <select
            id={id('class')}
            className={fieldInputClassName}
            value={cabinClass}
            disabled={Boolean(cabin)}
            onChange={(e) => setCabinClass(e.target.value as CabinClass)}
          >
            {(cabin ? [cabin.cabinClass] : freeClasses).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Seats" htmlFor={id('seats')} required error={errors.seats}>
          <input id={id('seats')} className={fieldInputClassName} type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} />
        </FormField>
        <FormField label="Price (USD)" htmlFor={id('price')} required error={errors.price}>
          <input id={id('price')} className={fieldInputClassName} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </FormField>
        <FormField label="Free bags" htmlFor={id('bags')} required error={errors.freeBags}>
          <input id={id('bags')} className={fieldInputClassName} type="number" min="0" value={freeBags} onChange={(e) => setFreeBags(e.target.value)} />
        </FormField>
        <FormField label="Max kg per bag" htmlFor={id('weight')} required error={errors.maxBagWeightKg}>
          <input id={id('weight')} className={fieldInputClassName} type="number" min="0" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </FormField>
      </div>
      {formError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {cabin ? 'Save cabin' : 'Add cabin'}
        </Button>
      </div>
    </form>
  );
}

/**
 * The cabins of a flight (FLT-04, FLT-05): each class once, with its seats,
 * price and baggage. Price changes never touch existing bookings and seats
 * cannot drop below those already booked or held (the backend checks it).
 * Cabins can only change while the flight is Scheduled.
 */
export function CabinManager({
  flightId,
  cabins,
  editable,
}: {
  flightId: string;
  cabins: FlightCabin[];
  editable: boolean;
}) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const freeClasses = CABIN_CLASSES.filter(
    (c) => !cabins.some((cabin) => cabin.cabinClass === c),
  );

  return (
    <section aria-labelledby="cabins-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="cabins-heading" className="text-lg font-semibold text-ink">
          Cabins
        </h2>
        {editable && freeClasses.length > 0 && editing !== 'new' && (
          <Button variant="secondary" onClick={() => setEditing('new')}>
            Add cabin
          </Button>
        )}
      </div>
      {editing === 'new' && (
        <CabinForm flightId={flightId} freeClasses={freeClasses} onDone={() => setEditing(null)} />
      )}
      {cabins.length === 0 && editing !== 'new' && (
        <EmptyState
          title="No cabins yet"
          message="Travellers cannot book a flight until it has at least one cabin with seats."
        />
      )}
      <ul className="space-y-3">
        {cabins.map((cabin) =>
          editing === cabin.id ? (
            <li key={cabin.id}>
              <CabinForm flightId={flightId} cabin={cabin} freeClasses={[]} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li
              key={cabin.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface p-4"
            >
              <span>
                <span className="font-medium text-ink">{cabin.cabinClass}</span>
                <span className="block text-sm text-ink-muted">
                  {cabin.totalSeats} seats ({cabin.seatsRemaining} left) ·{' '}
                  {formatMoney(cabin.price)} · {cabin.freeBags} free{' '}
                  {cabin.freeBags === 1 ? 'bag' : 'bags'} up to {cabin.maxBagWeightKg} kg
                </span>
              </span>
              {editable && (
                <Button variant="ghost" onClick={() => setEditing(cabin.id)}>
                  Edit
                </Button>
              )}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
