/**
 * Types for the itinerary budget endpoints (ITN-14, ITN-16, ITN-18), written
 * from the backend views. Entries are shown in the currency they were entered
 * in; only the summary is converted, and it says which day's exchange rates it
 * used.
 */

import type { Paginated } from './common';

export type BudgetCategory =
  | 'food'
  | 'accommodation'
  | 'in_city_transport'
  | 'activities';

export const BUDGET_CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'food', label: 'Food' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'in_city_transport', label: 'Transport in the city' },
  { value: 'activities', label: 'Activities' },
];

export type TransportMode =
  | 'flight'
  | 'train'
  | 'bus'
  | 'car'
  | 'ferry'
  | 'other';

export const TRANSPORT_MODES: { value: TransportMode; label: string }[] = [
  { value: 'flight', label: 'Flight' },
  { value: 'train', label: 'Train' },
  { value: 'bus', label: 'Bus' },
  { value: 'car', label: 'Car' },
  { value: 'ferry', label: 'Ferry' },
  { value: 'other', label: 'Other' },
];

export interface BudgetEntry {
  id: string;
  itineraryId: string;
  dayId: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
  note?: string;
}

export interface TransportCost {
  id: string;
  itineraryId: string;
  dayId: string;
  mode: TransportMode;
  fromCity: string;
  toCity: string;
  amount: number;
  currency: string;
}

/**
 * GET /itineraries/:id/budgets: one page of each list (GEN-05, 10 per page).
 * The same page number applies to both; each reports its own total.
 */
export interface BudgetList {
  entries: Paginated<BudgetEntry>;
  transportCosts: Paginated<TransportCost>;
}

/** Transport between cities is its own line in the summary (ITN-14). */
export type SummaryCategory = BudgetCategory | 'intercity_transport';

export const SUMMARY_CATEGORIES: { value: SummaryCategory; label: string }[] = [
  ...BUDGET_CATEGORIES,
  { value: 'intercity_transport', label: 'Transport between cities' },
];

export type CategoryAmounts = Record<SummaryCategory, number>;

export interface DayBreakdown extends CategoryAmounts {
  dayId: string;
  number: number;
  date: string;
  city: string;
  total: number;
}

/** GET /itineraries/:id/budget-summary, already converted into `currency`. */
export interface BudgetSummary {
  currency: string;
  /** Date of the exchange rates used (ITN-18); null when nothing needed converting. */
  rateDate: string | null;
  /** True when the rate provider was down and the last cached rates were used. */
  ratesStale: boolean;
  totals: CategoryAmounts & { total: number };
  byDay: DayBreakdown[];
}

/** The part of GET /itineraries/:id the budget panel needs: its numbered days. */
export interface ItineraryDayRef {
  id: string;
  number: number;
  date: string;
  city: string;
}

export interface CityOption {
  cityId: string;
  name: string;
  countryCode: string;
}

export interface BudgetEntryInput {
  category: BudgetCategory;
  amount: number;
  currency: string;
  note?: string;
}

export interface TransportCostInput {
  dayId: string;
  mode: TransportMode;
  fromCity: string;
  toCity: string;
  amount: number;
  currency: string;
}
