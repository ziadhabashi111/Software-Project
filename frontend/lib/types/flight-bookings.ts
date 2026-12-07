/**
 * Types for the flight booking endpoints (FLT-19 to FLT-26, PAY-02), written
 * from the backend views and DTOs. Amounts are in the platform currency, in
 * major units. Flight times come ready in each airport's local time (GEN-06).
 */

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED';

export type CabinClass = 'Economy' | 'Premium Economy' | 'Business' | 'First';
export const CABIN_CLASSES: CabinClass[] = [
  'Economy',
  'Premium Economy',
  'Business',
  'First',
];

export type PassengerType = 'adult' | 'child' | 'infant';
export type TripType = 'one-way' | 'round-trip';
export type BookingGroup = 'upcoming' | 'past' | 'cancelled';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/** One end of a flight, in its airport's local time. */
export interface FlightEnd {
  airport: { iataCode: string; name: string; cityId: string; timeZone: string };
  utc: string;
  localDate: string;
  localTime: string;
  utcOffset: string;
}

export interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface BaggagePolicy {
  extraBagPrice: number;
  maxExtraBags: number;
}

/** The parts of GET /flights/:id (FLT-17) the booking form needs. */
export interface BookableFlight {
  id: string;
  airline: { id: string; name: string; code: string };
  flightNumber: string;
  status: string;
  departure: FlightEnd;
  arrival: FlightEnd;
  durationMinutes: number;
  cabins: {
    id: string;
    cabinClass: CabinClass;
    price: number;
    seatsRemaining: number;
    freeBags: number;
    maxBagWeightKg: number;
  }[];
  baggagePolicy: BaggagePolicy | null;
  cancellationPolicy: CancellationTier[];
}

export interface Segment {
  flightId: string;
  flightNumber: string;
  airline: { id: string; name: string; code: string };
  cabinClass: CabinClass;
  departure: FlightEnd;
  arrival: FlightEnd;
  durationMinutes: number;
  farePerSeat: number;
  freeBags: number;
  maxBagWeightKg: number;
  extraBagPrice: number;
}

export interface BookedSegment extends Segment {
  flightStatus: string;
}

export interface BookingPolicies {
  cancellationTiers: CancellationTier[];
  baggagePolicy: BaggagePolicy | null;
}

export interface BookingPrice {
  fares: number;
  baggage: number;
  total: number;
  perSegment: number[];
}

/** Request body of the summary and the hold. */
export interface SegmentChoice {
  flightId: string;
  cabinClass: CabinClass;
}

export interface PassengerInput {
  fullName: string;
  dateOfBirth: string;
  documentNumber: string;
  type: PassengerType;
  extraBags?: number;
  extraBagWeightKg?: number;
}

export interface BookingRequest {
  outbound: SegmentChoice;
  return?: SegmentChoice;
  passengers: PassengerInput[];
}

/** POST /flight-bookings: the summary shown before payment (FLT-21). */
export interface BookingQuote {
  tripType: TripType;
  segments: Segment[];
  passengers: {
    fullName: string;
    type: PassengerType;
    extraBags: number;
    extraBagWeightKg: number | null;
    fare: number;
    baggageFee: number;
  }[];
  seats: number;
  price: BookingPrice;
  currency: string;
  policies: BookingPolicies;
}

export interface RefundQuote {
  daysBeforeDeparture: number;
  refundPercent: number;
  refundAmount: number;
}

export interface FlightBooking {
  id: string;
  reference: string | null;
  status: BookingStatus;
  statusLabel: string;
  tripType: TripType;
  segments: BookedSegment[];
  passengers: {
    fullName: string;
    dateOfBirth: string;
    documentNumber: string;
    type: PassengerType;
    extraBags: number;
    extraBagWeightKg: number | null;
    fare: number;
    baggageFee: number;
    seats: (string | null)[];
  }[];
  seats: number;
  price: BookingPrice;
  currency: string;
  policies: BookingPolicies;
  holdExpiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: 'user' | 'airline' | null;
  payment: {
    paymentIntentId: string | null;
    amount: number | null;
    currency: string | null;
    status: string | null;
  } | null;
  refund: {
    refundId: string | null;
    percent: number;
    amount: number;
    currency: string;
    status: string | null;
    failureReason: string | null;
  } | null;
  cancellation?: RefundQuote | null;
  createdAt: string;
}

export interface CancellationResult {
  cancelled: boolean;
  preview: RefundQuote & { byAirline: boolean };
  booking?: FlightBooking;
  message: string;
}

/** GET /bookings/flight/:id/policies (PAY-02). */
export interface FlightPoliciesView {
  bookingType: 'flight';
  cancellationTiers: CancellationTier[];
  baggage?: {
    baggagePolicy: BaggagePolicy | null;
    freeBags: number[];
    maxBagWeightKg: number[];
  };
  accepted: boolean;
  acceptedAt?: string;
}
