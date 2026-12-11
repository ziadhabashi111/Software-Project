'use client';

import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { CABIN_CLASSES, type CabinClass } from '@/lib/types/flight-bookings';
import type { Airport, FlightSortBy, SortOrder } from '@/lib/types/flights';

/** Everything the search form edits, as plain strings the inputs can hold. */
export interface SearchFilters {
  from: string;
  to: string;
  date: string;
  returnDate: string;
  roundTrip: boolean;
  adults: string;
  children: string;
  infants: string;
  cabinClass: CabinClass | '';
  minPrice: string;
  maxPrice: string;
  sortBy: FlightSortBy;
  order: SortOrder;
}

export const EMPTY_FILTERS: SearchFilters = {
  from: '',
  to: '',
  date: '',
  returnDate: '',
  roundTrip: false,
  adults: '1',
  children: '0',
  infants: '0',
  cabinClass: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'departure',
  order: 'asc',
};

/** A whole number from an input, or `fallback` when it is empty or not one. */
export function toCount(value: string, fallback: number): number {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isInteger(parsed) && parsed >= 0
    ? parsed
    : fallback;
}

function AirportSelect({
  id,
  value,
  airports,
  onChange,
}: {
  id: string;
  value: string;
  airports: Airport[];
  onChange: (code: string) => void;
}) {
  return (
    <select
      id={id}
      className={fieldInputClassName}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Choose an airport</option>
      {airports.map((airport) => (
        <option key={airport.iataCode} value={airport.iataCode}>
          {airport.iataCode}, {airport.name}
        </option>
      ))}
    </select>
  );
}

/**
 * The search inputs shared by the public flight search and the itinerary
 * search (FLT-11, FLT-12, FLT-15, ITN-26): airports, dates, one-way or round
 * trip, passenger types, cabin class, price range and sorting. In the
 * itinerary version there is no destination (it is the first day's city) and
 * the dates are optional because they default to the itinerary's.
 */
export function FlightSearchFields({
  idPrefix,
  filters,
  airports,
  errors,
  itinerary = false,
  onChange,
}: {
  idPrefix: string;
  filters: SearchFilters;
  airports: Airport[];
  errors: Record<string, string>;
  itinerary?: boolean;
  onChange: (change: Partial<SearchFilters>) => void;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const count = (
    name: 'adults' | 'children' | 'infants',
    label: string,
    hint: string,
  ) => (
    <FormField
      label={label}
      htmlFor={id(name)}
      hint={hint}
      error={errors[name]}
    >
      <input
        id={id(name)}
        className={fieldInputClassName}
        type="number"
        inputMode="numeric"
        min={name === 'adults' ? 1 : 0}
        max={9}
        value={filters[name]}
        onChange={(e) => onChange({ [name]: e.target.value })}
      />
    </FormField>
  );

  return (
    <div>
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-medium text-ink">Trip</legend>
        <label className="mr-4 inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name={id('trip')}
            checked={!filters.roundTrip}
            onChange={() => onChange({ roundTrip: false, returnDate: '' })}
          />
          One way
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name={id('trip')}
            checked={filters.roundTrip}
            onChange={() => onChange({ roundTrip: true })}
          />
          Round trip
        </label>
      </fieldset>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField
          label="From"
          htmlFor={id('from')}
          required
          error={errors.from}
        >
          <AirportSelect
            id={id('from')}
            value={filters.from}
            airports={airports}
            onChange={(from) => onChange({ from })}
          />
        </FormField>
        {!itinerary && (
          <FormField label="To" htmlFor={id('to')} required error={errors.to}>
            <AirportSelect
              id={id('to')}
              value={filters.to}
              airports={airports}
              onChange={(to) => onChange({ to })}
            />
          </FormField>
        )}
        <FormField
          label="Departure date"
          htmlFor={id('date')}
          required={!itinerary}
          error={errors.date}
          hint={
            itinerary
              ? 'Leave empty to use the itinerary start date. Local date at the departure airport.'
              : 'The local date at the departure airport.'
          }
        >
          <input
            id={id('date')}
            className={fieldInputClassName}
            type="date"
            value={filters.date}
            onChange={(e) => onChange({ date: e.target.value })}
          />
        </FormField>
        {filters.roundTrip && (
          <FormField
            label="Return date"
            htmlFor={id('returnDate')}
            required={!itinerary}
            error={errors.returnDate}
            hint={
              itinerary
                ? 'Leave empty to use the date of the last day.'
                : undefined
            }
          >
            <input
              id={id('returnDate')}
              className={fieldInputClassName}
              type="date"
              value={filters.returnDate}
              onChange={(e) => onChange({ returnDate: e.target.value })}
            />
          </FormField>
        )}
      </div>

      <div className="grid grid-cols-3 gap-x-3 sm:gap-x-4">
        {count('adults', 'Adults', '12 and over')}
        {count('children', 'Children', '2 to 11')}
        {count('infants', 'Infants', 'Under 2, no seat')}
      </div>

      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <FormField
            label="Cabin"
            htmlFor={id('cabin')}
            error={errors.cabinClass}
          >
            <select
              id={id('cabin')}
              className={fieldInputClassName}
              value={filters.cabinClass}
              onChange={(e) =>
                onChange({ cabinClass: e.target.value as CabinClass | '' })
              }
            >
              <option value="">Any cabin</option>
              {CABIN_CLASSES.map((cabin) => (
                <option key={cabin} value={cabin}>
                  {cabin}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField
          label="Lowest price"
          htmlFor={id('minPrice')}
          error={errors.minPrice}
        >
          <input
            id={id('minPrice')}
            className={fieldInputClassName}
            type="number"
            inputMode="decimal"
            min="0"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
          />
        </FormField>
        <FormField
          label="Highest price"
          htmlFor={id('maxPrice')}
          error={errors.maxPrice}
        >
          <input
            id={id('maxPrice')}
            className={fieldInputClassName}
            type="number"
            inputMode="decimal"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
          />
        </FormField>
        <div className="col-span-2 lg:col-span-1">
          <FormField label="Sort by" htmlFor={id('sort')}>
            <select
              id={id('sort')}
              className={fieldInputClassName}
              value={`${filters.sortBy}:${filters.order}`}
              onChange={(e) => {
                const [sortBy, order] = e.target.value.split(':');
                onChange({
                  sortBy: sortBy as FlightSortBy,
                  order: order as SortOrder,
                });
              }}
            >
              <option value="departure:asc">Departure, earliest first</option>
              <option value="price:asc">Price, lowest first</option>
              <option value="price:desc">Price, highest first</option>
              <option value="duration:asc">Duration, shortest first</option>
            </select>
          </FormField>
        </div>
      </div>
    </div>
  );
}
