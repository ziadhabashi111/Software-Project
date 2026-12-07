import type {
  BookingPolicies,
  BookingPrice,
  PassengerType,
  Segment,
} from '@/lib/types/flight-bookings';
import { duration, money } from './format';

const TYPE_LABEL: Record<PassengerType, string> = {
  adult: 'Adult',
  child: 'Child',
  infant: 'Infant',
};

/**
 * Lets a wide table scroll sideways inside itself on a phone instead of
 * being cut off. Layout only; the shell's DataTable replaces this.
 */
export function TableScroll({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      style={{ overflowX: 'auto', maxWidth: '100%' }}
    >
      {children}
    </div>
  );
}

export function passengerTypeLabel(type: PassengerType): string {
  return TYPE_LABEL[type];
}

/** One flight of the booking, in each airport's local time (GEN-06). */
export function SegmentCard({
  title,
  segment,
  currency,
}: {
  title: string;
  segment: Segment;
  currency: string;
}) {
  const { departure, arrival } = segment;
  return (
    <section aria-label={title}>
      <h3>
        {title}: {segment.airline.name} {segment.flightNumber}
      </h3>
      <dl>
        <dt>Departs</dt>
        <dd>
          {departure.airport.name} ({departure.airport.iataCode}),{' '}
          {departure.localDate} {departure.localTime} (UTC{departure.utcOffset})
        </dd>
        <dt>Arrives</dt>
        <dd>
          {arrival.airport.name} ({arrival.airport.iataCode}),{' '}
          {arrival.localDate} {arrival.localTime} (UTC{arrival.utcOffset})
        </dd>
        <dt>Duration</dt>
        <dd>{duration(segment.durationMinutes)}</dd>
        <dt>Cabin</dt>
        <dd>
          {segment.cabinClass}, {money(segment.farePerSeat, currency)} per seat
        </dd>
        <dt>Baggage</dt>
        <dd>
          {segment.freeBags} free bag(s) up to {segment.maxBagWeightKg} kg each
        </dd>
      </dl>
    </section>
  );
}

export function PassengerTable({
  passengers,
  currency,
}: {
  passengers: {
    fullName: string;
    type: PassengerType;
    extraBags: number;
    extraBagWeightKg: number | null;
    fare: number;
    baggageFee: number;
  }[];
  currency: string;
}) {
  return (
    <TableScroll label="Passengers">
      <table>
        <caption>Passengers</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Type</th>
            <th scope="col">Extra bags</th>
            <th scope="col">Fare</th>
            <th scope="col">Baggage fee</th>
          </tr>
        </thead>
        <tbody>
          {passengers.map((p, i) => (
            <tr key={i}>
              <td>{p.fullName}</td>
              <td>{passengerTypeLabel(p.type)}</td>
              <td>
                {p.extraBags > 0
                  ? `${p.extraBags} x ${p.extraBagWeightKg ?? '-'} kg`
                  : 'None'}
              </td>
              <td>{money(p.fare, currency)}</td>
              <td>{money(p.baggageFee, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

export function PriceBreakdown({
  price,
  currency,
}: {
  price: BookingPrice;
  currency: string;
}) {
  return (
    <dl aria-label="Price">
      <dt>Fares</dt>
      <dd>{money(price.fares, currency)}</dd>
      <dt>Extra baggage</dt>
      <dd>{money(price.baggage, currency)}</dd>
      <dt>
        <strong>Total</strong>
      </dt>
      <dd>
        <strong>{money(price.total, currency)}</strong>
      </dd>
    </dl>
  );
}

/** The airline policies the user accepts before paying (PAY-02). */
export function PolicyList({
  policies,
  currency,
}: {
  policies: BookingPolicies;
  currency: string;
}) {
  const tiers = [...policies.cancellationTiers].sort(
    (a, b) => b.daysBefore - a.daysBefore,
  );
  return (
    <section aria-label="Airline policies">
      <h3>Cancellation policy</h3>
      {tiers.length === 0 ? (
        <p>This airline gives no refund on cancellation.</p>
      ) : (
        <ul>
          {tiers.map((tier) => (
            <li key={tier.daysBefore}>
              {tier.daysBefore} or more days before departure:{' '}
              {tier.refundPercent}% refund
            </li>
          ))}
          <li>Closer to departure than that: no refund</li>
        </ul>
      )}
      <h3>Baggage policy</h3>
      {policies.baggagePolicy ? (
        <p>
          Up to {policies.baggagePolicy.maxExtraBags} extra bag(s) per
          passenger, {money(policies.baggagePolicy.extraBagPrice, currency)}{' '}
          each per flight.
        </p>
      ) : (
        <p>This airline does not sell extra bags.</p>
      )}
    </section>
  );
}
