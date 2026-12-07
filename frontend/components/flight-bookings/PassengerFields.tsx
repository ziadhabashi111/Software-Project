'use client';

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
  const describe = (field: string) =>
    error(field)
      ? { 'aria-invalid': true, 'aria-describedby': `${id(field)}-error` }
      : {};
  const message = (field: string) =>
    error(field) && (
      <span id={`${id(field)}-error`} role="alert">
        {error(field)}
      </span>
    );
  const wantsBags = Number(value.extraBags || '0') > 0;

  return (
    <fieldset disabled={disabled}>
      <legend>Passenger {index + 1}</legend>

      <p>
        <label htmlFor={id('fullName')}>
          Full name (as on the passport or ID)
        </label>
        <br />
        <input
          id={id('fullName')}
          type="text"
          autoComplete="off"
          maxLength={100}
          required
          value={value.fullName}
          onChange={(e) => onChange({ ...value, fullName: e.target.value })}
          {...describe('fullName')}
        />{' '}
        {message('fullName')}
      </p>

      <p>
        <label htmlFor={id('dateOfBirth')}>Date of birth</label>
        <br />
        <input
          id={id('dateOfBirth')}
          type="date"
          required
          max={travelDate}
          value={value.dateOfBirth}
          onChange={(e) => {
            const dateOfBirth = e.target.value;
            // Pick the type the date of birth implies; the user can still see and change it.
            const type =
              passengerTypeFor(dateOfBirth, travelDate) ?? value.type;
            onChange({ ...value, dateOfBirth, type });
          }}
          {...describe('dateOfBirth')}
        />{' '}
        {message('dateOfBirth')}
      </p>

      <p>
        <label htmlFor={id('type')}>Passenger type</label>
        <br />
        <select
          id={id('type')}
          value={value.type}
          onChange={(e) =>
            onChange({ ...value, type: e.target.value as PassengerType })
          }
          {...describe('type')}
        >
          <option value="adult">Adult (12+)</option>
          <option value="child">Child (2-11)</option>
          <option value="infant">Infant (under 2)</option>
        </select>{' '}
        {message('type')}
      </p>

      <p>
        <label htmlFor={id('documentNumber')}>Passport or ID number</label>
        <br />
        <input
          id={id('documentNumber')}
          type="text"
          autoComplete="off"
          maxLength={30}
          required
          value={value.documentNumber}
          onChange={(e) =>
            onChange({ ...value, documentNumber: e.target.value })
          }
          {...describe('documentNumber')}
        />{' '}
        {message('documentNumber')}
      </p>

      {maxExtraBags > 0 ? (
        <>
          <p>
            <label htmlFor={id('extraBags')}>
              Extra bags (0 to {maxExtraBags})
            </label>
            <br />
            <input
              id={id('extraBags')}
              type="number"
              inputMode="numeric"
              min={0}
              max={maxExtraBags}
              step={1}
              value={value.extraBags}
              onChange={(e) =>
                onChange({ ...value, extraBags: e.target.value })
              }
              {...describe('extraBags')}
            />{' '}
            {message('extraBags')}
          </p>
          {wantsBags && (
            <p>
              <label htmlFor={id('extraBagWeightKg')}>
                Weight of each extra bag in kg (up to {maxBagWeightKg})
              </label>
              <br />
              <input
                id={id('extraBagWeightKg')}
                type="number"
                inputMode="decimal"
                min={0.1}
                max={maxBagWeightKg}
                step={0.1}
                value={value.extraBagWeightKg}
                onChange={(e) =>
                  onChange({ ...value, extraBagWeightKg: e.target.value })
                }
                {...describe('extraBagWeightKg')}
              />{' '}
              {message('extraBagWeightKg')}
            </p>
          )}
        </>
      ) : (
        <p>This airline does not sell extra bags.</p>
      )}

      {canRemove && (
        <button type="button" onClick={onRemove}>
          Remove passenger {index + 1}
        </button>
      )}
    </fieldset>
  );
}
