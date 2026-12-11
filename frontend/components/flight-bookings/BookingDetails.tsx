import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { bookingStatusBadge, formatDate, formatMoney } from '@/lib/format';
import type { FlightBooking } from '@/lib/types/flight-bookings';
import {
  extraBagsLabel,
  Facts,
  linkClassName,
  Notice,
  Panel,
  passengerTypeLabel,
  PolicyList,
  PriceBreakdown,
  sectionTitleClassName,
  SegmentCard,
} from './BookingParts';
import { CancelBooking } from './CancelBooking';
import { ETicketButton } from './ETicketButton';
import { moneyStatus } from './format';

type Passenger = FlightBooking['passengers'][number] & { index: number };

function StatusNote({ booking }: { booking: FlightBooking }) {
  switch (booking.status) {
    case 'PENDING_PAYMENT':
      return (
        <Notice tone="warning">
          This booking is not paid yet and your seats are held for a short time
          only.{' '}
          <Link href={`/flights/book/${booking.id}`} className="underline">
            Continue to payment
          </Link>
        </Notice>
      );
    case 'CONFIRMED':
      return (
        <Notice tone="success">
          Your booking is confirmed
          {booking.confirmedAt ? ` (${formatDate(booking.confirmedAt)})` : ''}.
          Keep your booking reference for check-in.
        </Notice>
      );
    case 'COMPLETED':
      return <Notice tone="info">This trip is completed.</Notice>;
    case 'EXPIRED':
      return (
        <Notice tone="neutral">
          The payment time ran out, so the seats were released and nothing was
          charged.{' '}
          <Link href="/flights" className={linkClassName}>
            Search flights again
          </Link>
        </Notice>
      );
    case 'CANCELLED':
      return (
        <Notice tone="neutral">
          {booking.cancelledBy === 'airline'
            ? 'The airline cancelled this flight.'
            : 'You cancelled this booking.'}
          {booking.cancelledAt
            ? ` Cancelled on ${formatDate(booking.cancelledAt)}.`
            : ''}
        </Notice>
      );
  }
}

function paymentRows(booking: FlightBooking): [string, ReactNode][] {
  const rows: [string, ReactNode][] = [
    [
      'Payment status',
      booking.payment ? moneyStatus(booking.payment.status) : 'Not paid',
    ],
  ];
  if (booking.payment) {
    rows.push([
      'Amount paid',
      formatMoney(
        booking.payment.amount,
        booking.payment.currency ?? booking.currency,
      ),
    ]);
  }
  if (booking.refund) {
    rows.push(
      ['Refund status', moneyStatus(booking.refund.status)],
      [
        'Refund amount',
        `${formatMoney(booking.refund.amount, booking.refund.currency)} (${booking.refund.percent}%)`,
      ],
    );
  }
  return rows;
}

/**
 * FLT-23, FLT-25, FLT-26: one booking with its flights, passengers, price,
 * payment and refund status, the e-ticket and the cancel action, and links
 * to choose seats (FLT-28) and change a flight (FLT-27). For a
 * Confirmed booking this is also the confirmation page. Rendered on the
 * server; only the e-ticket and cancel buttons run in the browser.
 */
export function BookingDetails({ booking }: { booking: FlightBooking }) {
  const hasTicket =
    booking.status === 'CONFIRMED' || booking.status === 'COMPLETED';
  const status = bookingStatusBadge(booking.status);
  const currency = booking.currency;

  const passengers: Passenger[] = booking.passengers.map((p, index) => ({
    ...p,
    index,
  }));
  const columns: Column<Passenger>[] = [
    { header: 'Passenger', cell: (p) => p.fullName },
    { header: 'Type', cell: (p) => passengerTypeLabel(p.type) },
    {
      header: 'Date of birth',
      cell: (p) => formatDate(p.dateOfBirth),
      className: 'whitespace-nowrap',
    },
    { header: 'Passport or ID', cell: (p) => p.documentNumber },
    { header: 'Extra bags', cell: extraBagsLabel },
    {
      header: 'Seat',
      cell: (p) =>
        p.type === 'infant'
          ? 'No seat'
          : p.seats.map((seat) => seat ?? 'Not chosen').join(' / '),
    },
    { header: 'Fare', cell: (p) => formatMoney(p.fare, currency) },
    { header: 'Baggage fee', cell: (p) => formatMoney(p.baggageFee, currency) },
  ];

  return (
    <article aria-labelledby="booking-title" className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="booking-title" className={sectionTitleClassName}>
          {booking.reference
            ? `Booking ${booking.reference}`
            : 'Flight booking'}
        </h2>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <StatusNote booking={booking} />
      {hasTicket && (
        <ETicketButton bookingId={booking.id} reference={booking.reference} />
      )}

      {booking.segments.map((segment, i) => (
        <SegmentCard
          key={segment.flightId}
          title={i === 0 ? 'Outbound' : 'Return'}
          segment={segment}
          currency={currency}
        >
          {booking.status === 'CONFIRMED' && (
            <Link
              href={`/flights/bookings/${booking.id}/seats?segment=${i}`}
              aria-label={`Choose seats on flight ${segment.flightNumber}`}
              className={linkClassName}
            >
              Choose seats
            </Link>
          )}
          {booking.status === 'CONFIRMED' &&
            segment.flightStatus === 'Scheduled' && (
              <Link
                href={`/flights/bookings/${booking.id}/change?segment=${i}`}
                aria-label={`Change flight ${segment.flightNumber}`}
                className={linkClassName}
              >
                Change flight
              </Link>
            )}
        </SegmentCard>
      ))}

      <DataTable
        columns={columns}
        rows={passengers}
        keyFor={(p) => String(p.index)}
      />

      <PriceBreakdown price={booking.price} currency={currency} />

      <Panel title="Payment and refund">
        <Facts rows={paymentRows(booking)} />
        {booking.refund?.status === 'FAILED' && (
          <div className="mt-3">
            <Notice tone="danger">
              The refund could not be sent. Please contact support and quote
              your booking reference.
            </Notice>
          </div>
        )}
      </Panel>

      <PolicyList policies={booking.policies} currency={currency} />

      {booking.cancellation && (
        <Panel title="Cancel this booking">
          <p className="mb-3">
            Cancelling now would refund{' '}
            {formatMoney(booking.cancellation.refundAmount, currency)} (
            {booking.cancellation.refundPercent}%).
          </p>
          <CancelBooking booking={booking} />
        </Panel>
      )}

      <p>
        <Link href="/flights/bookings" className={linkClassName}>
          Back to my flight bookings
        </Link>
      </p>
    </article>
  );
}
