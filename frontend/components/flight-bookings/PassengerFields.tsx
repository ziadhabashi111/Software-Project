'use client';

import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import type { PassengerType } from '@/lib/types/flight-bookings';
import { passengerTypeFor } from './passenger-rules';

/** Form state of one passenger; numbers stay text until submit. */
export interface PassengerDraft {
  fullName: string;
  dateOfBirth: string;
  documentNumber: string;
  type: PassengerType;
  extraBags: string;
  extraBagWeightKg: string;
}

export function emptyPassenger(type: PassengerType): PassengerDraft {
  return {
    fullName: '',
    dateOfBirth: '',
    documentNumber: '',
    type,
    extraBags: '0',
    extraBagWeightKg: '',
  };
}

export function PassengerFields({
  index,
  value,
  errors,
  travelDate,
  maxExtraBags,
  maxBagWeightKg,
  canRemove,
  disabled,
  onChange,
  onRemove,
}: {
  index: number;
  value: PassengerDraft;
  errors: Record<string, string>;
  travelDate: string;
  maxExtraBags: number;
  maxBagWeightKg: number;
  canRemove: boolean;
  disabled: boolean;
  onChange: (next: PassengerDraft) => void;
  onRemove: () => void;
}) {
  const id = (field: string) => `passenger-${index}-${field}`;
  const error = (field: string) => errors[`passengers.${index}.${field}`];
  /** Ties the input to the error text FormField renders under it. */
  const describe = (field: string) =>
    error(field)
      ? { 'aria-invalid': true, 'aria-describedby': `${id(field)}-error` }
      : {};
  const wantsBags = Number(value.extraBags || '0') > 0;

  return (
    <fieldset
      disabled={disabled}
      className="mb-4 rounded-lg border border-border bg-surface p-4"
    >
      <legend className="px-1 font-semibold text-ink">
        Passenger {index + 1}
      </legend>

      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <FormField
          label="Full name"
          htmlFor={id('fullName')}
          hint="As on the passport or ID"
          error={error('fullName')}
          required
        >
          <input
            id={id('fullName')}
            type="text"
            autoComplete="off"
            maxLength={100}
            required
            className={fieldInputClassName}
            value={value.fullName}
            onChange={(e) => onChange({ ...value, fullName: e.target.value })}
            {...describe('fullName')}
          />
        </FormField>

        <FormField
          label="Passport or ID number"
          htmlFor={id('documentNumber')}
          error={error('documentNumber')}
          required
        >
          <input
            id={id('documentNumber')}
            type="text"
            autoComplete="off"
            maxLength={30}
            required
            className={fieldInputClassName}
            value={value.documentNumber}
            onChange={(e) =>
              onChange({ ...value, documentNumber: e.target.value })
            }
            {...describe('documentNumber')}
          />
        </FormField>

        <FormField
          label="Date of birth"
          htmlFor={id('dateOfBirth')}
          error={error('dateOfBirth')}
          required
        >
          <input
            id={id('dateOfBirth')}
            type="date"
            required
            max={travelDate}
            className={fieldInputClassName}
            value={value.dateOfBirth}
            onChange={(e) => {
              const dateOfBirth = e.target.value;
              // Pick the type the date of birth implies; the user can still see and change it.
              const type =
                passengerTypeFor(dateOfBirth, travelDate) ?? value.type;
              onChange({ ...value, dateOfBirth, type });
            }}
            {...describe('dateOfBirth')}
          />
        </FormField>

        <FormField
          label="Passenger type"
          htmlFor={id('type')}
          error={error('type')}
          required
        >
          <select
            id={id('type')}
            className={fieldInputClassName}
            value={value.type}
            onChange={(e) =>
              onChange({ ...value, type: e.target.value as PassengerType })
            }
            {...describe('type')}
          >
            <option value="adult">Adult (12+)</option>
            <option value="child">Child (2-11)</option>
            <option value="infant">Infant (under 2)</option>
          </select>
        </FormField>

        {maxExtraBags > 0 && (
          <FormField
            label={`Extra bags (0 to ${maxExtraBags})`}
            htmlFor={id('extraBags')}
            error={error('extraBags')}
          >
            <input
              id={id('extraBags')}
              type="number"
              inputMode="numeric"
              min={0}
              max={maxExtraBags}
              step={1}
              className={fieldInputClassName}
              value={value.extraBags}
              onChange={(e) =>
                onChange({ ...value, extraBags: e.target.value })
              }
              {...describe('extraBags')}
            />
          </FormField>
        )}

        {maxExtraBags > 0 && wantsBags && (
          <FormField
            label="Weight of each extra bag (kg)"
            htmlFor={id('extraBagWeightKg')}
            hint={`Up to ${maxBagWeightKg} kg`}
            error={error('extraBagWeightKg')}
            required
          >
            <input
              id={id('extraBagWeightKg')}
              type="number"
              inputMode="decimal"
              min={0.1}
              max={maxBagWeightKg}
              step={0.1}
              className={fieldInputClassName}
              value={value.extraBagWeightKg}
              onChange={(e) =>
                onChange({ ...value, extraBagWeightKg: e.target.value })
              }
              {...describe('extraBagWeightKg')}
            />
          </FormField>
        )}
      </div>

      {maxExtraBags === 0 && (
        <p className="text-sm text-ink-muted">
          This airline does not sell extra bags.
        </p>
      )}

      {canRemove && (
        <Button variant="ghost" onClick={onRemove}>
          Remove passenger {index + 1}
        </Button>
      )}
    </fieldset>
  );
}
