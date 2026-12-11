/** Types for the itinerary editor (ITN-01, 03, 05, 07, 08, 09, 10, 12, 20). */

export type Visibility = 'private' | 'public';

export interface ActivityImage {
  id: string;
  url: string;
}

export interface ActivityView {
  id: string;
  name: string;
  description?: string;
  /** HH:mm in the day's local reading; optional. */
  time?: string;
  cost?: number;
  currency?: string;
  images: ActivityImage[];
}

export interface DayView {
  id: string;
  /** 1-based position; the date is startDate + (number - 1). */
  number: number;
  date: string;
  city: string;
  notes?: string;
  activities: ActivityView[];
}

/** A run of consecutive days in the same city (ITN-08), with a budget subtotal. */
export interface GroupView {
  city: string;
  startDay: number;
  endDay: number;
  dayCount: number;
  startDate: string;
  endDate: string;
  dayIds: string[];
  subtotal: { amount: number; currency: string } | null;
}

export interface ClonedFrom {
  itineraryId: string;
  authorId: string;
  authorName: string;
}

export interface ItineraryView {
  id: string;
  title: string;
  countries: string[];
  startDate: string;
  visibility: Visibility;
  isHidden: boolean;
  days: DayView[];
  groups: GroupView[];
  clonedFrom?: ClonedFrom;
  createdAt: string;
  updatedAt: string;
}

export interface ItinerarySummary {
  id: string;
  title: string;
  countries: string[];
  startDate: string;
  dayCount: number;
  visibility: Visibility;
  updatedAt: string;
}

/** POST /itineraries (ITN-01). */
export interface CreateItineraryRequest {
  title: string;
  countries: string[];
  startDate: string;
}

/** PATCH /itineraries/:id (ITN-03, ITN-20). Any subset. */
export interface UpdateItineraryRequest {
  title?: string;
  countries?: string[];
  startDate?: string;
  visibility?: Visibility;
}

/** POST /itineraries/:id/days (ITN-07). */
export interface CreateDayRequest {
  city: string;
  notes?: string;
}

/** PATCH /itineraries/:id/days/:dayId (ITN-07). null on notes clears it. */
export interface UpdateDayRequest {
  city?: string;
  notes?: string | null;
}

/** POST /itineraries/:id/days/:dayId/activities (ITN-09). */
export interface CreateActivityRequest {
  name: string;
  description?: string;
  time?: string;
  cost?: number;
  currency?: string;
}

/** PATCH /activities/:id (ITN-09). null clears an optional field. */
export interface UpdateActivityRequest {
  name?: string;
  description?: string | null;
  time?: string | null;
  cost?: number | null;
  currency?: string | null;
}

/** A country from GET /countries (GEN-12). */
export interface CountryOption {
  code: string;
  name: string;
  currency: string;
}

/** A city from GET /cities (GEN-12). */
export interface CityOption {
  cityId: string;
  name: string;
  countryCode: string;
}

/** Backend caps for the editor. */
export const MAX_DAYS = 60;
export const MAX_ACTIVITY_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
