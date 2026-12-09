import type { ReactNode } from 'react';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney, type Tone } from '@/lib/format';
import type {
  CancellationTier,
  HotelReservation,
  ReservedRoom,
} from '@/lib/types/hotel-bookings';

export const linkClassName = 'text-brand-700 hover:underline';
export const pageTitleClassName = 'text-2xl font-semibold text-ink';
export const sectionTitleClassName = 'text-lg font-semibold text-ink';
export const inputClassName =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink';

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

/** A titled card: one part of a reservation. */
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

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export function nightsLabel(nights: number): string {
  return plural(nights, 'night');
}

/** "2 adults, 1 child" */
export function guestsLabel(adults: number, children: number): string {
  const parts = [plural(adults, 'adult')];
  if (children > 0) parts.push(plural(children, 'child', 'children'));
  return parts.join(', ');
}

/** "Room 101 (Deluxe)" */
export function roomLabel(room: { name: string; type?: string | null }) {
  return room.type ? `${room.name} (${room.type})` : room.name;
}

const MONEY_STATUS: Record<string, string> = {
  NONE: 'No refund',
  PENDING: 'Pending',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
  SUCCEEDED: 'Paid',
};

/** Payment and refund statuses as the user reads them; missing is a dash. */
export function moneyStatus(status: string | null | undefined): string {
  if (!status) return '—';
  return (
    MONEY_STATUS[status] ?? status.charAt(0) + status.slice(1).toLowerCase()
  );
}

/** The stay: hotel, dates, nights and guests. */
export function StayPanel({
  reservation,
  checkInTime,
  checkOutTime,
}: {
  reservation: HotelReservation;
  checkInTime?: string;
  checkOutTime?: string;
}) {
  const { checkIn, checkOut, nights, guests } = reservation;
  return (
    <Panel title={reservation.hotel.name}>
      <Facts
        rows={[
          [
            'Check-in',
            `${formatDate(checkIn)}${checkInTime ? ` from ${checkInTime}` : ''}`,
          ],
          [
            'Check-out',
            `${formatDate(checkOut)}${checkOutTime ? ` by ${checkOutTime}` : ''}`,
          ],
          ['Length of stay', nightsLabel(nights)],
          ['Guests', guestsLabel(guests.adults, guests.children)],
        ]}
      />
    </Panel>
  );
}

type RoomRow = ReservedRoom & { index: number };

/** Each reserved room with its guests and price, then the total. */
export function RoomsTable({ reservation }: { reservation: HotelReservation }) {
  const { currency } = reservation;
  const rows: RoomRow[] = reservation.rooms.map((room, index) => ({
    ...room,
    index,
  }));
  const columns: Column<RoomRow>[] = [
    { header: 'Room', cell: roomLabel },
    {
      header: 'Guests',
      cell: (r) => guestsLabel(r.adults, r.childrenAges.length),
    },
    {
      header: 'Children ages',
      cell: (r) =>
        r.childrenAges.length > 0 ? r.childrenAges.join(', ') : '—',
    },
    {
      header: 'Per night',
      cell: (r) => formatMoney(r.pricePerNight, currency),
    },
    { header: 'Subtotal', cell: (r) => formatMoney(r.subtotal, currency) },
  ];
  return (
    <div className="space-y-2">
      <DataTable
        columns={columns}
        rows={rows}
        keyFor={(r) => String(r.index)}
      />
      <p className="text-right text-base text-ink">
        Total: <strong>{formatMoney(reservation.totalPrice, currency)}</strong>
      </p>
    </div>
  );
}

/** The hotel's cancellation tiers as the user reads them (HTL-10, PAY-02). */
export function CancellationPolicy({ tiers }: { tiers: CancellationTier[] }) {
  const sorted = [...tiers].sort((a, b) => b.daysBefore - a.daysBefore);
  if (sorted.length === 0) {
    return <p>This hotel gives no refund on cancellation.</p>;
  }
  return (
    <ul className="list-disc pl-5">
      {sorted.map((tier) => (
        <li key={tier.daysBefore}>
          {tier.daysBefore} or more days before check-in: {tier.refundPercent}%
          refund
        </li>
      ))}
      <li>Closer to check-in than that: no refund</li>
    </ul>
  );
}
