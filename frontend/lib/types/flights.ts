/**
 * Types for the flight search, flight details and airline endpoints (FLT-01 to
 * FLT-30), written from the backend views. Prices are in the platform currency
 * (USD) in major units, and every flight time comes ready in its airport's own
 * time zone (GEN-06). Types shared with the booking pages live in
 * `flight-bookings.ts` and are imported from there, not redeclared.
 */

import type { Paginated } from './common';
import type {
  BaggagePolicy,
  BookableFlight,
  CabinClass,
  CancellationTier,
  FlightEnd,
} from './flight-bookings';

export type { BaggagePolicy, BookableFlight, CabinClass, CancellationTier, FlightEnd };

/** The status of a flight (FLT-30). Departed is computed from the departure time too. */
export type FlightStatus = 'Scheduled' | 'Cancelled' | 'Departed';

export interface FlightCabin {
  id: string;
  cabinClass: CabinClass;
  price: number;
  totalSeats: number;
  seatsRemaining: number;
  freeBags: number;
  maxBagWeightKg: number;
}

/** A flight as every list returns it (search, the airline's flights). */
export interface FlightView {
  id: string;
  airline: { id: string; name: string; code: string };
  flightNumber: string;
  status: FlightStatus;
  departure: FlightEnd;
  arrival: FlightEnd;
  durationMinutes: number;
  cabins: FlightCabin[];
}

/** A search result: only the cabins that match are listed (FLT-11). */
export interface FlightSearchItem extends FlightView {
  /** Lowest fare among the matching cabins. */
  fromPrice: number;
}

/** GET /flights/:id (FLT-17): the flight with its airline's policies. */
export interface FlightDetails extends FlightView {
  baggagePolicy: BaggagePolicy | null;
  cancellationPolicy: CancellationTier[];
}

export interface FlightSearchResult {
  outbound: Paginated<FlightSearchItem>;
  /** Present for a round trip (FLT-12). */
  return: Paginated<FlightSearchItem> | null;
  /** "No flights found" when a requested direction has no match. */
  message: string | null;
}

/** GET /itineraries/:id/flights (ITN-26): the same result plus what was searched. */
export interface ItineraryFlightSearchResult extends FlightSearchResult {
  searched: {
    originAirport: string;
    destinationCity: string;
    destinationAirports: string[];
    date: string;
    returnDate: string | null;
  };
}

export interface Airport {
  iataCode: string;
  name: string;
  cityId: string;
  countryCode: string;
  timeZone: string;
}

export type FlightSortBy = 'price' | 'duration' | 'departure';
export type SortOrder = 'asc' | 'desc';

/** The filters the search form edits. Everything is a string or a number the URL can carry. */
export interface FlightSearchParams {
  from: string;
  /** Not used by the itinerary search: its destination is the first day's city. */
  to?: string;
  date?: string;
  returnDate?: string;
  adults: number;
  children: number;
  infants: number;
  cabinClass?: CabinClass;
  minPrice?: string;
  maxPrice?: string;
  sortBy: FlightSortBy;
  order: SortOrder;
  page: number;
}

/** An airline as GET /airlines/:id returns it (FLT-01, FLT-08, FLT-09). */
export interface AirlineView {
  id: string;
  name: string;
  code: string;
  logoUrl: string | null;
  isActive: boolean;
  baggagePolicy: BaggagePolicy | null;
  cancellationPolicy: CancellationTier[];
}

/** POST /flights (FLT-03). Times are the LOCAL wall time at each airport; the API stores UTC. */
export interface CreateFlightInput {
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
}

/** PATCH /flights/:id (FLT-05). A changed airport needs its matching local time. */
export type UpdateFlightInput = Partial<Omit<CreateFlightInput, 'flightNumber'>>;

/** POST /flights/:id/cabins (FLT-04). */
export interface CabinInput {
  cabinClass: CabinClass;
  seats: number;
  price: number;
  freeBags: number;
  maxBagWeightKg: number;
}

/** PATCH /flights/:id/cabins/:cabinId (FLT-04, FLT-05). */
export type UpdateCabinInput = Partial<Omit<CabinInput, 'cabinClass'>>;

/** POST /flights/:id/cancel (FLT-06). */
export interface CancelFlightResult {
  flight: FlightView;
  cancelledBookings: number;
  notifiedPassengers: number;
}

/** One booking on a flight as the airline's moderator sees it (FLT-29). */
export interface FlightBookingRow {
  reference: string;
  passengerNames: string[];
  cabinClass: CabinClass;
  seats: number;
  status: 'Confirmed' | 'Cancelled';
}

/** GET /flights/:id/bookings (FLT-29): bookings and seats remaining per cabin. */
export interface FlightBookingsView {
  flight: { id: string; flightNumber: string; status: FlightStatus };
  cabins: { cabinClass: CabinClass; totalSeats: number; seatsRemaining: number }[];
  bookings: Paginated<FlightBookingRow>;
}

/** PUT /airlines/:id/baggage-policy (FLT-08). */
export interface BaggagePolicyInput {
  extraBagPrice: number;
  maxExtraBags: number;
}
