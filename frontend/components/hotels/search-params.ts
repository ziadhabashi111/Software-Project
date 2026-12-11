import type { Stay } from '@/lib/types/hotels';

/** The hotel search as it lives in the URL (GEN-14). Everything is text, as typed. */
export interface HotelSearchValues {
  city: string;
  country: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  rooms: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
  sort: string;
  page: number;
}

export type PageSearch = Record<string, string | string[] | undefined>;

/** The sort options and what each sends to the API (HTL-12). */
export const SORTS = [
  { value: 'price-asc', label: 'Lowest price', sortBy: 'price', order: 'asc' },
  { value: 'price-desc', label: 'Highest price', sortBy: 'price', order: 'desc' },
  { value: 'rating-desc', label: 'Best rated', sortBy: 'rating', order: 'desc' },
  { value: 'rating-asc', label: 'Lowest rated', sortBy: 'rating', order: 'asc' },
];

export function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

export function pageNumber(value: string | string[] | undefined): number {
  const parsed = Number(firstValue(value));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function readSearch(params: PageSearch): HotelSearchValues {
  const city = firstValue(params.city);
  const sort = firstValue(params.sort);
  return {
    city,
    // A city already fixes the country, so the more specific choice wins.
    country: city ? '' : firstValue(params.country),
    checkIn: firstValue(params.checkIn),
    checkOut: firstValue(params.checkOut),
    guests: firstValue(params.guests) || '2',
    rooms: firstValue(params.rooms) || '1',
    minPrice: firstValue(params.minPrice),
    maxPrice: firstValue(params.maxPrice),
    minRating: firstValue(params.minRating),
    sort: SORTS.some((s) => s.value === sort) ? sort : SORTS[0].value,
    page: pageNumber(params.page),
  };
}

/** Whether the visitor has searched, or just opened the page. */
export function hasSearched(values: HotelSearchValues): boolean {
  return Boolean(
    values.city || values.country || values.checkIn || values.checkOut,
  );
}

/** What the search cannot run without; the backend checks everything else. */
export function missingFields(
  values: HotelSearchValues,
): Record<string, string> {
  return {
    ...(values.city || values.country
      ? {}
      : { city: 'Choose a city or a country.' }),
    ...(values.checkIn ? {} : { checkIn: 'Choose a check-in date.' }),
    ...(values.checkOut ? {} : { checkOut: 'Choose a check-out date.' }),
  };
}

function filledQuery(values: HotelSearchValues): URLSearchParams {
  const query = new URLSearchParams();
  const keys = [
    'city',
    'country',
    'checkIn',
    'checkOut',
    'guests',
    'rooms',
    'minPrice',
    'maxPrice',
    'minRating',
  ] as const;
  for (const key of keys) if (values[key]) query.set(key, values[key]);
  return query;
}

/** The query `GET /hotels/search` expects. */
export function apiQuery(values: HotelSearchValues): URLSearchParams {
  const query = filledQuery(values);
  const sort = SORTS.find((s) => s.value === values.sort) ?? SORTS[0];
  query.set('sortBy', sort.sortBy);
  query.set('order', sort.order);
  query.set('page', String(values.page));
  return query;
}

/** The address of this search on another page of results. */
export function searchHref(values: HotelSearchValues, page: number): string {
  const query = filledQuery(values);
  if (values.sort !== SORTS[0].value) query.set('sort', values.sort);
  if (page > 1) query.set('page', String(page));
  return `/hotels?${query}`;
}

/** A hotel's page, keeping the dates so its free rooms show straight away. */
export function hotelHref(id: string, stay?: Stay): string {
  if (!stay) return `/hotels/${id}`;
  const query = new URLSearchParams({
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
  });
  return `/hotels/${id}?${query}`;
}

/** Today as the backend counts it (UTC), the earliest check-in it accepts. */
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
