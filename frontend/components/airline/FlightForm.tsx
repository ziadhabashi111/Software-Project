'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { createFlight, updateFlight } from '@/lib/api/airline';
import type {
  Airport,
  FlightView,
  UpdateFlightInput,
} from '@/lib/types/flights';

/** The datetime-local value of an airport-local date and time. */
const localValue = (end: FlightView['departure']) =>
  `${end.localDate}T${end.localTime}`;

/**
 * Create a flight (FLT-03) or change its times and airports (FLT-05).
 *
 * The times are the LOCAL wall time at each airport. The `datetime-local`
 * value is sent exactly as typed: never turned into a Date, which would shift
 * it by the browser's own time zone. The backend converts to UTC using the
 * airport's zone. Changing an airport therefore needs its time sent too, and
 * airports cannot change once the flight has a booking or hold.
 */
export function FlightForm({
  airports,
  flight,
}: {
  airports: Airport[];
  flight?: FlightView;
}) {
  const router = useRouter();
  const toast = useToast();
  const [flightNumber, setFlightNumber] = useState(flight?.flightNumber ?? '');
  const [from, setFrom] = useState(flight?.departure.airport.iataCode ?? '');
  const [to, setTo] = useState(flight?.arrival.airport.iataCode ?? '');
  const [departure, setDeparture] = useState(
    flight ? localValue(flight.departure) : '',
  );
  const [arrival, setArrival] = useState(flight ? localValue(flight.arrival) : '');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const zoneOf = (code: string) =>
    airports.find((a) => a.iataCode === code)?.timeZone;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const missing: Record<string, string> = {};
    if (!flight && !flightNumber.trim()) missing.flightNumber = 'Enter the flight number.';
    if (!from) missing.departureAirport = 'Choose the departure airport.';
    if (!to) missing.arrivalAirport = 'Choose the arrival airport.';
    if (from && from === to) missing.arrivalAirport = 'Choose two different airports.';
    if (!departure) missing.departureTime = 'Enter the departure time.';
    if (!arrival) missing.arrivalTime = 'Enter the arrival time.';
    setErrors(missing);
    if (Object.keys(missing).length > 0) return;

    setBusy(true);
    setFormError('');
    try {
      if (!flight) {
        const created = await createFlight({
          flightNumber: flightNumber.trim().toUpperCase(),
          departureAirport: from,
          arrivalAirport: to,
          departureTime: departure,
          arrivalTime: arrival,
        });
        toast.show('Flight created. Add its cabins next.', 'success');
        router.push(`/airline/flights/${created.id}`);
        return;
      }
      const fromChanged = from !== flight.departure.airport.iataCode;
      const toChanged = to !== flight.arrival.airport.iataCode;
      const changes: UpdateFlightInput = {
        ...(fromChanged ? { departureAirport: from } : {}),
        ...(toChanged ? { arrivalAirport: to } : {}),
        // A new airport has another zone, so its time must be sent with it.
        ...(fromChanged || departure !== localValue(flight.departure)
          ? { departureTime: departure }
          : {}),
        ...(toChanged || arrival !== localValue(flight.arrival)
          ? { arrivalTime: arrival }
          : {}),
      };
      if (Object.keys(changes).length === 0) {
        toast.show('Nothing to save.', 'info');
        return;
      }
      await updateFlight(flight.id, changes);
      toast.show('Flight updated. Passengers with a confirmed booking are told about time changes.', 'success');
      router.refresh();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (error instanceof ApiRequestError && error.code === 'AIRPORTS_LOCKED') {
        setErrors({ departureAirport: error.message });
      } else if (Object.keys(fields).length === 0) {
        setFormError(errorMessage(error));
      }
      if (error instanceof ApiRequestError && error.code === 'FLIGHT_CHANGED') {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const airportOptions = (
    <>
      <option value="">Choose an airport</option>
      {airports.map((airport) => (
        <option key={airport.iataCode} value={airport.iataCode}>
          {airport.iataCode} · {airport.name}
        </option>
      ))}
    </>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-4"
      aria-label={flight ? 'Edit flight' : 'New flight'}
    >
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField
          label="Flight number"
          htmlFor="flight-number"
          required={!flight}
          error={errors.flightNumber}
          hint={flight ? 'The flight number cannot be changed.' : 'For example MS985.'}
        >
          <input
            id="flight-number"
            className={fieldInputClassName}
            value={flightNumber}
            disabled={Boolean(flight)}
            maxLength={8}
            onChange={(e) => setFlightNumber(e.target.value)}
          />
        </FormField>
        <div />
        <FormField
          label="From"
          htmlFor="flight-from"
          required
          error={errors.departureAirport}
          hint={flight ? 'Airports can change only until the first booking.' : undefined}
        >
          <select
            id="flight-from"
            className={fieldInputClassName}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            {airportOptions}
          </select>
        </FormField>
        <FormField label="To" htmlFor="flight-to" required error={errors.arrivalAirport}>
          <select
            id="flight-to"
            className={fieldInputClassName}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          >
            {airportOptions}
          </select>
        </FormField>
        <FormField
          label="Departure time"
          htmlFor="flight-departure"
          required
          error={errors.departureTime}
          hint={`Local time at the departure airport${zoneOf(from) ? ` (${zoneOf(from)})` : ''}.`}
        >
          <input
            id="flight-departure"
            className={fieldInputClassName}
            type="datetime-local"
            value={departure}
            onChange={(e) => setDeparture(e.target.value)}
          />
        </FormField>
        <FormField
          label="Arrival time"
          htmlFor="flight-arrival"
          required
          error={errors.arrivalTime}
          hint={`Local time at the arrival airport${zoneOf(to) ? ` (${zoneOf(to)})` : ''}.`}
        >
          <input
            id="flight-arrival"
            className={fieldInputClassName}
            type="datetime-local"
            value={arrival}
            onChange={(e) => setArrival(e.target.value)}
          />
        </FormField>
      </div>
      {formError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          {flight ? 'Save changes' : 'Create flight'}
        </Button>
      </div>
    </form>
  );
}
