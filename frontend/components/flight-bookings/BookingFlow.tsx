'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  holdFlightBooking,
  quoteFlightBooking,
} from '@/lib/api/flight-bookings';
import type {
  BookableFlight,
  BookingQuote,
  BookingRequest,
  CabinClass,
  PassengerType,
} from '@/lib/types/flight-bookings';
import { Button } from '@/components/ui/Button';
import { ApiRequestError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { loginHref } from '@/lib/routes';
import { errorMessage, fieldMessages } from './api-error';
import {
  linkClassName,
  Notice,
  PassengerTable,
  PolicyList,
  PriceBreakdown,
  sectionTitleClassName,
  SegmentCard,
} from './BookingParts';
import {
  emptyPassenger,
  PassengerDraft,
  PassengerFields,
} from './PassengerFields';
import {
  MAX_PASSENGERS,
  passengerMixError,
  passengerTypeFor,
} from './passenger-rules';

export interface FlightChoice {
  flight: BookableFlight;
  cabinClass: CabinClass;
}

interface Problem {
  message: string;
  /** Extra action offered with the message. */
  action?: 'login' | 'search';
}

const DOCUMENT_PATTERN = /^[A-Za-z0-9-]{3,30}$/;

/** Field-level checks before asking the backend (hints only; GEN-02). */
function validate(
  passengers: PassengerDraft[],
  travelDate: string,
  maxExtraBags: number,
  maxBagWeightKg: number,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const today = new Date().toISOString().slice(0, 10);

  passengers.forEach((p, i) => {
    const at = (field: string) => `passengers.${i}.${field}`;
    if (p.fullName.trim() === '')
      errors[at('fullName')] = 'Enter the full name';
    if (!DOCUMENT_PATTERN.test(p.documentNumber.trim())) {
      errors[at('documentNumber')] = 'Use 3 to 30 letters, digits or dashes';
    }
    if (p.dateOfBirth === '') {
      errors[at('dateOfBirth')] = 'Enter the date of birth';
    } else if (p.dateOfBirth > today) {
      errors[at('dateOfBirth')] = 'Date of birth cannot be in the future';
    } else {
      const actual = passengerTypeFor(p.dateOfBirth, travelDate);
      if (actual && actual !== p.type) {
        errors[at('type')] =
          `This passenger is ${actual === 'child' ? 'a' : 'an'} ${actual} on the travel date (adult 12+, child 2-11, infant under 2)`;
      }
    }
    const bags = Number(p.extraBags || '0');
    if (!Number.isInteger(bags) || bags < 0) {
      errors[at('extraBags')] = 'Enter a whole number of bags';
    } else if (bags > maxExtraBags) {
      errors[at('extraBags')] =
        maxExtraBags === 0
          ? 'This airline does not sell extra bags'
          : `At most ${maxExtraBags} extra bag(s) per passenger`;
    } else if (bags > 0) {
      const weight = Number(p.extraBagWeightKg);
      if (p.extraBagWeightKg === '' || !(weight > 0)) {
        errors[at('extraBagWeightKg')] = 'Enter the weight of each extra bag';
      } else if (weight > maxBagWeightKg) {
        errors[at('extraBagWeightKg')] =
          `Each bag can weigh at most ${maxBagWeightKg} kg`;
      }
    }
  });

  const mix = passengerMixError(passengers.map((p) => p.type));
  if (mix) errors.passengers = mix;
  return errors;
}

function toRequest(
  outbound: FlightChoice,
  returning: FlightChoice | null,
  passengers: PassengerDraft[],
): BookingRequest {
  return {
    outbound: {
      flightId: outbound.flight.id,
      cabinClass: outbound.cabinClass,
    },
    ...(returning
      ? {
          return: {
            flightId: returning.flight.id,
            cabinClass: returning.cabinClass,
          },
        }
      : {}),
    passengers: passengers.map((p) => {
      const bags = Number(p.extraBags || '0');
      return {
        fullName: p.fullName.trim(),
        dateOfBirth: p.dateOfBirth,
        documentNumber: p.documentNumber.trim(),
        type: p.type,
        ...(bags > 0
          ? { extraBags: bags, extraBagWeightKg: Number(p.extraBagWeightKg) }
          : {}),
      };
    }),
  };
}

/**
 * Booking steps before payment: passengers and baggage (FLT-19), then the
 * summary (FLT-21), then the seat hold (FLT-22), which leads to the policy
 * and payment step at /flights/book/[id].
 */
export function BookingFlow({
  outbound,
  returning,
  initialTypes,
  returnTo,
}: {
  outbound: FlightChoice;
  returning: FlightChoice | null;
  initialTypes: PassengerType[];
  /** This page's own URL, to come back to after logging in (ACC-10). */
  returnTo: string;
}) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [passengers, setPassengers] = useState<PassengerDraft[]>(() =>
    initialTypes.map(emptyPassenger),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [busy, setBusy] = useState(false);

  const travelDate = outbound.flight.departure.localDate;
  const choices = returning ? [outbound, returning] : [outbound];
  const maxExtraBags = Math.min(
    ...choices.map((c) => c.flight.baggagePolicy?.maxExtraBags ?? 0),
  );
  const maxBagWeightKg = Math.min(
    ...choices.map(
      (c) =>
        c.flight.cabins.find((cabin) => cabin.cabinClass === c.cabinClass)
          ?.maxBagWeightKg ?? 0,
    ),
  );

  function update(index: number, next: PassengerDraft) {
    setPassengers((list) => list.map((p, i) => (i === index ? next : p)));
  }

  function fail(error: unknown) {
    const fields = fieldMessages(error);
    const status = error instanceof ApiRequestError ? error.status : 0;
    const code = error instanceof ApiRequestError ? error.code : undefined;
    setErrors(fields);
    if (status === 401) {
      setProblem({ message: 'Log in to book this flight.', action: 'login' });
    } else if (code === 'EMAIL_NOT_VERIFIED') {
      setProblem({
        message:
          'Verify your email address before booking. Check your inbox for the link.',
      });
    } else if (status === 403) {
      setProblem({ message: 'Only traveller accounts can book flights.' });
    } else if (code === 'SEATS_UNAVAILABLE') {
      setProblem({
        message:
          'There are not enough seats left on this flight for your passengers.',
        action: 'search',
      });
    } else if (Object.keys(fields).length > 0) {
      setQuote(null);
      setProblem({ message: 'Please fix the highlighted fields.' });
    } else {
      setProblem({ message: errorMessage(error) });
    }
  }

  async function showSummary(event: React.FormEvent) {
    event.preventDefault();
    const found = validate(
      passengers,
      travelDate,
      maxExtraBags,
      maxBagWeightKg,
    );
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setProblem({ message: 'Please fix the highlighted fields.' });
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      setQuote(
        await quoteFlightBooking(toRequest(outbound, returning, passengers)),
      );
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  async function proceedToPayment() {
    setBusy(true);
    setProblem(null);
    try {
      const booking = await holdFlightBooking(
        toRequest(outbound, returning, passengers),
      );
      router.push(`/flights/book/${booking.id}`);
    } catch (error) {
      fail(error);
      setBusy(false);
    }
  }

  // Said up front, so nobody fills in the form only to be stopped at the end.
  const blocked: Problem | null = authLoading
    ? null
    : !user
      ? { message: 'Log in to book this flight.', action: 'login' }
      : user.role !== 'user'
        ? { message: 'Only traveller accounts can book flights.' }
        : !user.emailVerified
          ? {
              message:
                'Verify your email address before booking. Check your inbox for the link.',
            }
          : null;

  const say = (p: Problem, tone: 'danger' | 'warning') => (
    <div className="my-4">
      <Notice tone={tone}>
        {p.message}{' '}
        {p.action === 'login' && (
          <Link href={loginHref(returnTo)} className="underline">
            Log in
          </Link>
        )}
        {p.action === 'search' && (
          <Link href="/flights" className="underline">
            Search again
          </Link>
        )}
      </Notice>
    </div>
  );
  const alert = problem && say(problem, 'danger');

  if (quote) {
    return (
      <section aria-labelledby="summary-title" className="mt-6 space-y-4">
        <h2 id="summary-title" className={sectionTitleClassName}>
          Booking summary
        </h2>
        {quote.segments.map((segment, i) => (
          <SegmentCard
            key={segment.flightId}
            title={i === 0 ? 'Outbound' : 'Return'}
            segment={segment}
            currency={quote.currency}
          />
        ))}
        <PassengerTable
          passengers={quote.passengers}
          currency={quote.currency}
        />
        <PriceBreakdown price={quote.price} currency={quote.currency} />
        <PolicyList policies={quote.policies} currency={quote.currency} />
        <p className="text-sm text-ink-muted">
          Continuing holds your {quote.seats} seat(s) for 10 minutes while you
          accept the policies and pay.
        </p>
        {alert}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => setQuote(null)}
            disabled={busy}
          >
            Edit passengers
          </Button>
          <Button onClick={proceedToPayment} busy={busy}>
            Continue to payment
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={showSummary}
      noValidate
      aria-labelledby="passengers-title"
      className="mt-6"
    >
      <h2 id="passengers-title" className={sectionTitleClassName}>
        Passengers and baggage
      </h2>
      <p className="mb-4 mt-1 text-sm text-ink-muted">
        Passenger type is checked against the date of birth on the outbound
        departure date ({formatDate(travelDate)}): adult 12+, child 2-11, infant
        under 2. Infants pay 10% of the fare and have no seat.
      </p>
      {blocked && say(blocked, 'warning')}
      {passengers.map((passenger, i) => (
        <PassengerFields
          key={i}
          index={i}
          value={passenger}
          errors={errors}
          travelDate={travelDate}
          maxExtraBags={maxExtraBags}
          maxBagWeightKg={maxBagWeightKg}
          canRemove={passengers.length > 1}
          disabled={busy}
          onChange={(next) => update(i, next)}
          onRemove={() =>
            setPassengers((list) => list.filter((_, at) => at !== i))
          }
        />
      ))}
      {errors.passengers && (
        <div className="mb-4">
          <Notice tone="danger">{errors.passengers}</Notice>
        </div>
      )}
      <Button
        variant="secondary"
        disabled={busy || passengers.length >= MAX_PASSENGERS}
        onClick={() =>
          setPassengers((list) => [...list, emptyPassenger('adult')])
        }
      >
        Add passenger
      </Button>
      {alert}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" busy={busy} disabled={blocked !== null}>
          Review booking
        </Button>
        <Link href="/flights" className={linkClassName}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
