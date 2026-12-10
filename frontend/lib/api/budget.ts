import { api } from '@/lib/api';
import { allPages } from '@/lib/api/all-pages';
import type { Paginated } from '@/lib/types/common';
import type {
  BudgetEntry,
  BudgetEntryInput,
  BudgetList,
  BudgetSummary,
  CityOption,
  ItineraryDayRef,
  TransportCost,
  TransportCostInput,
} from '@/lib/types/budget';

/** Budget calls made from the browser (ITN-14, ITN-16, ITN-18). */

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

/** The numbered days of an itinerary: what the entry forms let the user pick. */
export async function getItineraryDays(
  itineraryId: string,
): Promise<ItineraryDayRef[]> {
  const itinerary = await api<{ days: ItineraryDayRef[] }>(
    `/itineraries/${itineraryId}`,
  );
  return itinerary.days.map(({ id, number, date, city }) => ({
    id,
    number,
    date,
    city,
  }));
}

/** One page of the budget entries and of the transport costs, as entered (original currency). */
export function listBudget(
  itineraryId: string,
  page = 1,
): Promise<BudgetList> {
  return api<BudgetList>(`/itineraries/${itineraryId}/budgets?page=${page}`);
}

/** Totals by category and by day, converted. Without `currency`, the user's preferred one. */
export function getBudgetSummary(
  itineraryId: string,
  currency?: string,
): Promise<BudgetSummary> {
  const query = currency ? `?currency=${encodeURIComponent(currency)}` : '';
  return api<BudgetSummary>(`/itineraries/${itineraryId}/budget-summary${query}`);
}

export function createBudgetEntry(
  itineraryId: string,
  dayId: string,
  input: BudgetEntryInput,
): Promise<BudgetEntry> {
  return api<BudgetEntry>(
    `/itineraries/${itineraryId}/days/${dayId}/budgets`,
    send('POST', input),
  );
}

export function updateBudgetEntry(
  id: string,
  input: Partial<BudgetEntryInput>,
): Promise<BudgetEntry> {
  return api<BudgetEntry>(`/budgets/${id}`, send('PATCH', input));
}

export function deleteBudgetEntry(id: string): Promise<void> {
  return api<void>(`/budgets/${id}`, send('DELETE'));
}

export function createTransportCost(
  itineraryId: string,
  input: TransportCostInput,
): Promise<TransportCost> {
  return api<TransportCost>(
    `/itineraries/${itineraryId}/transport-costs`,
    send('POST', input),
  );
}

export function updateTransportCost(
  id: string,
  input: Partial<TransportCostInput>,
): Promise<TransportCost> {
  return api<TransportCost>(`/transport-costs/${id}`, send('PATCH', input));
}

export function deleteTransportCost(id: string): Promise<void> {
  return api<void>(`/transport-costs/${id}`, send('DELETE'));
}

/** Supported currency codes (GEN-12), for the selectors. */
export async function listCurrencyCodes(): Promise<string[]> {
  const currencies = await allPages((page) =>
    api<Paginated<{ code: string }>>(`/currencies?page=${page}&limit=10`),
  );
  return currencies.map((currency) => currency.code).sort();
}

/** The predefined cities (GEN-12), for the transport form's from/to selectors. */
export function listCities(): Promise<CityOption[]> {
  return allPages((page) =>
    api<Paginated<CityOption>>(`/cities?page=${page}&limit=10`),
  );
}
