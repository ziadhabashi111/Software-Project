import {
  CABIN_CLASSES,
  type CabinClass,
} from '@/lib/types/flight-bookings';
import type {
  FlightSearchParams,
  FlightSortBy,
  SortOrder,
} from '@/lib/types/flights';
import { EMPTY_FILTERS, type SearchFilters } from './FlightSearchFields';

type Raw = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';

function whole(value: string, fallback: number, min: number): number {
  const parsed = Number(value);
  return value !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= 9
    ? parsed
    : fallback;
}

/**
 * Reads the search from the URL (the URL is the state, so refresh, back and
 * shared links work). `filters` always fills the form; `params` is set only
 * when there is enough to search: both airports and a date.
 */
export function parseSearch(raw: Raw): {
  filters: SearchFilters;
  params: FlightSearchParams | null;
} {
  const sort = first(raw.sortBy);
  const order = first(raw.order);
  const cabin = first(raw.cabinClass);
  const returnDate = first(raw.returnDate);
  const page = Number(first(raw.page));

  const filters: SearchFilters = {
    ...EMPTY_FILTERS,
    from: first(raw.from).toUpperCase(),
    to: first(raw.to).toUpperCase(),
    date: first(raw.date),
    returnDate,
    roundTrip: returnDate !== '',
    adults: String(whole(first(raw.adults), 1, 1)),
    children: String(whole(first(raw.children), 0, 0)),
    infants: String(whole(first(raw.infants), 0, 0)),
    cabinClass: CABIN_CLASSES.includes(cabin as CabinClass)
      ? (cabin as CabinClass)
      : '',
    minPrice: first(raw.minPrice),
    maxPrice: first(raw.maxPrice),
    sortBy: (['price', 'duration', 'departure'] as FlightSortBy[]).includes(
      sort as FlightSortBy,
    )
      ? (sort as FlightSortBy)
      : 'departure',
    order: order === 'desc' ? ('desc' as SortOrder) : 'asc',
  };

  if (!filters.from || !filters.to || !filters.date) {
    return { filters, params: null };
  }
  return {
    filters,
    params: {
      from: filters.from,
      to: filters.to,
      date: filters.date,
      ...(filters.returnDate ? { returnDate: filters.returnDate } : {}),
      adults: Number(filters.adults),
      children: Number(filters.children),
      infants: Number(filters.infants),
      ...(filters.cabinClass ? { cabinClass: filters.cabinClass } : {}),
      ...(filters.minPrice ? { minPrice: filters.minPrice } : {}),
      ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
      sortBy: filters.sortBy,
      order: filters.order,
      page: Number.isInteger(page) && page >= 1 ? page : 1,
    },
  };
}
