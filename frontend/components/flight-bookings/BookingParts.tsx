import type { ReactNode } from 'react';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
import { formatMoney, type Tone } from '@/lib/format';
import type {
  BookingPolicies,
  BookingPrice,
  PassengerType,
  Segment,
} from '@/lib/types/flight-bookings';
import { airportTime, duration } from './format';

export const linkClassName = 'text-brand-700 hover:underline';
export const pageTitleClassName = 'text-2xl font-semibold text-ink';
export const sectionTitleClassName = 'text-lg font-semibold text-ink';

const TYPE_LABEL: Record<PassengerType, string> = {
  adult: 'Adult',
  child: 'Child',
  infant: 'Infant',
};

export function passengerTypeLabel(type: PassengerType): string {
  return TYPE_LABEL[type];
}

export function extraBagsLabel(p: {
  extraBags: number;
  extraBagWeightKg: number | null;
}): string {
  return p.extraBags > 0
    ? `${p.extraBags} × ${p.extraBagWeightKg ?? '—'} kg`
    : 'None';
}

const NOTICE_TONES: Record<Tone, string> = {
  success: 'border-success/30 bg-success-bg text-success',
  warning: 'border-warning/30 bg-warning-bg text-warning',
  danger: 'border-danger/30 bg-danger-bg text-danger',
  info: 'border-info/30 bg-info-bg text-info',
  neutral: 'border-border bg-surface-muted text-ink',
};

/** An inline message. `danger` is announced as an alert, the rest as a status. */
export function Notice({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('rounded-md border p-3 text-sm', NOTICE_TONES[tone])}
    >
      {children}
    </div>
  );
}

/** A titled card: one part of a booking. */
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-lg border border-border bg-surface p-4"
    >
      <h3 className="font-semibold text-ink">{title}</h3>
      <div className="mt-3 text-sm text-ink">{children}</div>
    </section>
  );
}

/** Label and value pairs; stacked on a phone, side by side from `sm` up. */
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="m-0 sm:col-span-2">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One flight of the booking, in each airport's local time (GEN-06). */
export function SegmentCard({
  title,
  segment,
  currency,
  children,
}: {
  title: string;
  segment: Segment;
  currency: string;
  /** Actions for this flight (choose seats, change flight), under the facts. */
  children?: ReactNode;
}) {
  const { departure, arrival } = segment;
  return (
    <Panel title={`${title}: ${segment.airline.name} ${segment.flightNumber}`}>
      <Facts
        rows={[
          [
            'Departs',
            `${departure.airport.name} (${departure.airport.iataCode}), ${airportTime(departure)}`,
          ],
          [
            'Arrives',
            `${arrival.airport.name} (${arrival.airport.iataCode}), ${airportTime(arrival)}`,
          ],
          ['Duration', duration(segment.durationMinutes)],
          [
            'Cabin',
            `${segment.cabinClass}, ${formatMoney(segment.farePerSeat, currency)} per seat`,
          ],
          [
            'Baggage',
            `${segment.freeBags} free bag(s) up to ${segment.maxBagWeightKg} kg each`,
          ],
        ]}
      />
      {children && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{children}</div>
      )}
    </Panel>
  );
}

interface PricedPassenger {
  fullName: string;
  type: PassengerType;
  extraBags: number;
  extraBagWeightKg: number | null;
  fare: number;
  baggageFee: number;
}

export function PassengerTable({
  passengers,
  currency,
}: {
  passengers: PricedPassenger[];
  currency: string;
}) {
  const rows = passengers.map((p, index) => ({ ...p, index }));
  const columns: Column<(typeof rows)[number]>[] = [
    { header: 'Passenger', cell: (p) => p.fullName },
    { header: 'Type', cell: (p) => passengerTypeLabel(p.type) },
    { header: 'Extra bags', cell: extraBagsLabel },
    { header: 'Fare', cell: (p) => formatMoney(p.fare, currency) },
    { header: 'Baggage fee', cell: (p) => formatMoney(p.baggageFee, currency) },
  ];
  return (
    <DataTable columns={columns} rows={rows} keyFor={(p) => String(p.index)} />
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
    <Panel title="Price">
      <Facts
        rows={[
          ['Fares', formatMoney(price.fares, currency)],
          ['Extra baggage', formatMoney(price.baggage, currency)],
          [
            'Total',
            <strong key="total" className="text-base">
              {formatMoney(price.total, currency)}
            </strong>,
          ],
        ]}
      />
    </Panel>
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
    <Panel title="Airline policies">
      <h4 className="font-medium text-ink">Cancellation</h4>
      {tiers.length === 0 ? (
        <p className="mt-1">This airline gives no refund on cancellation.</p>
      ) : (
        <ul className="mt-1 list-disc pl-5">
          {tiers.map((tier) => (
            <li key={tier.daysBefore}>
              {tier.daysBefore} or more days before departure:{' '}
              {tier.refundPercent}% refund
            </li>
          ))}
          <li>Closer to departure than that: no refund</li>
        </ul>
      )}
      <h4 className="mt-3 font-medium text-ink">Baggage</h4>
      <p className="mt-1">
        {policies.baggagePolicy
          ? `Up to ${policies.baggagePolicy.maxExtraBags} extra bag(s) per passenger, ${formatMoney(policies.baggagePolicy.extraBagPrice, currency)} each per flight.`
          : 'This airline does not sell extra bags.'}
      </p>
    </Panel>
  );
}
