/** Public itineraries (ITN-21), as Swagger documents them. */

export interface PublicItineraryListItem {
  id: string;
  title: string;
  countries: string[];
  startDate: string;
  dayCount: number;
  author: { id: string; name: string };
  updatedAt: string;
}

export interface PublicActivity {
  id: string;
  name: string;
  description?: string;
  time?: string;
  cost?: number;
  currency?: string;
  images: { id: string; url: string }[];
}

export interface PublicDay {
  id: string;
  number: number;
  date: string;
  city: string;
  notes?: string;
  activities: PublicActivity[];
}

export interface PublicCityGroup {
  city: string;
  startDay: number;
  endDay: number;
  dayCount: number;
  startDate: string;
  endDate: string;
  dayIds: string[];
  subtotal: { amount: number; currency: string } | null;
}

export type BudgetCategoryKey =
  | 'food'
  | 'accommodation'
  | 'in_city_transport'
  | 'activities'
  | 'intercity_transport';

export type CategoryAmounts = Record<BudgetCategoryKey, number>;

export interface BudgetDayRow extends CategoryAmounts {
  dayId: string;
  number: number;
  date: string;
  city: string;
  total: number;
}

export interface PublicBudget {
  currency: string;
  rateDate: string | null;
  ratesStale: boolean;
  totals: CategoryAmounts & { total: number };
  byDay: BudgetDayRow[];
}

/** `GET /itineraries/public/:id`. */
export interface PublicItineraryView {
  id: string;
  title: string;
  countries: string[];
  startDate: string;
  days: PublicDay[];
  groups: PublicCityGroup[];
  author: { id: string; name: string };
  budget: PublicBudget | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicItinerarySearch {
  q?: string;
  country?: string;
  city?: string;
  minDays?: string;
  maxDays?: string;
  page: number;
}
