import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import type { City, Country } from '@/lib/types/hotels';
import { SORTS, today, type HotelSearchValues } from './search-params';

/**
 * HTL-11, HTL-12: the hotel search and its filters. A plain GET form, so the
 * search lives in the URL (refresh, back and shared links keep it) and the
 * server does the filtering, sorting and paging. A new search starts at page 1.
 */
export function HotelSearchForm({
  values,
  cities,
  countries,
  errors,
}: {
  values: HotelSearchValues;
  cities: City[];
  countries: Country[];
  errors: Record<string, string>;
}) {
  const field = (name: string) => ({
    id: `hotel-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `hotel-${name}-error` : undefined,
    className: fieldInputClassName,
  });
  return (
    <form
      method="get"
      action="/hotels"
      noValidate
      aria-label="Search hotels"
      className="rounded-lg border-t-4 border-signal bg-surface p-5 shadow-lift sm:p-6"
    >
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField
          label="City"
          htmlFor="hotel-city"
          error={errors.city}
          hint="Or leave it empty and choose a country."
        >
          <select {...field('city')} defaultValue={values.city}>
            <option value="">Any city</option>
            {countries.map((country) => {
              const inCountry = cities.filter(
                (city) => city.countryCode === country.code,
              );
              return inCountry.length === 0 ? null : (
                <optgroup key={country.code} label={country.name}>
                  {inCountry.map((city) => (
                    <option key={city.cityId} value={city.cityId}>
                      {city.name}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </FormField>
        <FormField
          label="Country"
          htmlFor="hotel-country"
          error={errors.country}
          hint="Used when no city is chosen."
        >
          <select {...field('country')} defaultValue={values.country}>
            <option value="">Any country</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Sort by" htmlFor="hotel-sort">
          <select {...field('sort')} defaultValue={values.sort}>
            {SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Check-in"
          htmlFor="hotel-checkIn"
          error={errors.checkIn}
          required
        >
          <input
            {...field('checkIn')}
            type="date"
            min={today()}
            defaultValue={values.checkIn}
          />
        </FormField>
        <FormField
          label="Check-out"
          htmlFor="hotel-checkOut"
          error={errors.checkOut}
          required
        >
          <input
            {...field('checkOut')}
            type="date"
            min={today()}
            defaultValue={values.checkOut}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Guests" htmlFor="hotel-guests" error={errors.guests}>
            <input
              {...field('guests')}
              type="number"
              min={1}
              max={40}
              defaultValue={values.guests}
            />
          </FormField>
          <FormField label="Rooms" htmlFor="hotel-rooms" error={errors.rooms}>
            <input
              {...field('rooms')}
              type="number"
              min={1}
              max={9}
              defaultValue={values.rooms}
            />
          </FormField>
        </div>
        <FormField
          label="Lowest price per night (USD)"
          htmlFor="hotel-minPrice"
          error={errors.minPrice}
        >
          <input
            {...field('minPrice')}
            type="number"
            min={0}
            step="0.01"
            defaultValue={values.minPrice}
          />
        </FormField>
        <FormField
          label="Highest price per night (USD)"
          htmlFor="hotel-maxPrice"
          error={errors.maxPrice}
        >
          <input
            {...field('maxPrice')}
            type="number"
            min={0}
            step="0.01"
            defaultValue={values.maxPrice}
          />
        </FormField>
        <FormField
          label="Guest rating"
          htmlFor="hotel-minRating"
          error={errors.minRating}
          hint="Hotels without ratings are left out when this is set."
        >
          <select {...field('minRating')} defaultValue={values.minRating}>
            <option value="">Any rating</option>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating === 5 ? '5 only' : `${rating} or more`}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <div className="flex items-center justify-end gap-4">
        <Link href="/hotels" className="text-sm text-brand-700 hover:underline">
          Clear
        </Link>
        <Button type="submit">Search hotels</Button>
      </div>
    </form>
  );
}
