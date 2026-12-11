'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { updateAirline } from '@/lib/api/airline';
import type { AirlineView } from '@/lib/types/flights';

/**
 * Edit the airline's name and code (FLT-01). The logo has its own upload above. The code is two or three letters
 * or digits and must be unique: the backend answers 409 on the code field if
 * another airline has it. Only this airline's moderator can save.
 */
export function AirlineProfileForm({ airline }: { airline: AirlineView }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(airline.name);
  const [code, setCode] = useState(airline.code);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const changes = {
      ...(name.trim() !== airline.name ? { name: name.trim() } : {}),
      ...(code.trim().toUpperCase() !== airline.code
        ? { code: code.trim().toUpperCase() }
        : {}),
    };
    if (Object.keys(changes).length === 0) {
      toast.show('Nothing to save.', 'info');
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      await updateAirline(airline.id, changes);
      toast.show('Airline profile saved.', 'success');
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
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-4"
      aria-label="Airline profile"
    >
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField label="Name" htmlFor="airline-name" required error={errors.name}>
          <input
            id="airline-name"
            className={fieldInputClassName}
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField
          label="Code"
          htmlFor="airline-code"
          required
          error={errors.code}
          hint="Two or three letters or digits, for example MS."
        >
          <input
            id="airline-code"
            className={fieldInputClassName}
            value={code}
            maxLength={3}
            onChange={(e) => setCode(e.target.value)}
          />
        </FormField>
      </div>
      {formError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
