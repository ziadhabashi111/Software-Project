import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { bookingStatusBadge, formatDate, formatMoney } from '@/lib/format';
import type { HotelReservation } from '@/lib/types/hotel-bookings';
import { CancelReservation } from './CancelReservation';
import {
  Facts,
  linkClassName,
  moneyStatus,
  Notice,
  Panel,
  RoomsTable,
  sectionTitleClassName,
  StayPanel,
} from './Parts';

function StatusNote({ reservation }: { reservation: HotelReservation }) {
  switch (reservation.status) {
    case 'PENDING_PAYMENT':
      return (
        <Notice tone="warning">
          This booking is not paid yet and your rooms are held for a short time
          only.{' '}
          <Link href={`/hotels/book/${reservation.id}`} className="underline">
            Continue to payment
          </Link>
        </Notice>
      );
    case 'CONFIRMED':
      return (
        <Notice tone="success">
          Your booking is confirmed
          {reservation.confirmedAt
            ? ` (${formatDate(reservation.confirmedAt)})`
            : ''}
          . Show your booking reference at check-in.
        </Notice>
      );
    case 'COMPLETED':
      return (
        <Notice tone="info">
          This stay is completed.{' '}
          <Link
            href={`/hotels/bookings/${reservation.id}/review`}
            className="underline"
          >
            Review your stay
          </Link>
        </Notice>
      );
    case 'EXPIRED':
      return (
        <Notice tone="neutral">
          The payment time ran out, so the rooms were released and nothing was
          charged.{' '}
          <Link href="/hotels" className={linkClassName}>
            Search hotels again
          </Link>
        </Notice>
      );
    case 'CANCELLED':
      return (
        <Notice tone="neutral">
          This booking was cancelled
          {reservation.cancelledAt
            ? ` on ${formatDate(reservation.cancelledAt)}`
            : ''}
          .
        </Notice>
      );
  }
}

function paymentRows(reservation: HotelReservation): [string, ReactNode][] {
  const { payment, refund, currency } = reservation;
  const rows: [string, ReactNode][] = [
    ['Payment status', payment ? moneyStatus(payment.status) : 'Not paid'],
  ];
  if (payment?.amount !== undefined) {
    rows.push([
      'Amount paid',
      formatMoney(payment.amount, payment.currency ?? currency),
    ]);
  }
  if (refund) {
    rows.push(['Refund status', moneyStatus(refund.status)]);
    if (refund.amount !== undefined) {
      rows.push([
        'Refund amount',
        `${formatMoney(refund.amount, refund.currency ?? currency)}${
          refund.percentage !== undefined ? ` (${refund.percentage}%)` : ''
        }`,
      ]);
    }
  }
  return rows;
}

/** Cancellable now: Confirmed and check-in still ahead (the backend decides). */
function canCancel(reservation: HotelReservation): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return reservation.status === 'CONFIRMED' && reservation.checkIn > today;
}

/**
 * HTL-17, HTL-20, HTL-21: one reservation with its stay, rooms, price,
 * payment and refund status, and the cancel action. For a Confirmed
 * reservation this is also the confirmation page. Rendered on the server;
 * only the cancel button runs in the browser.
 */
export function ReservationDetails({
  reservation,
}: {
  reservation: HotelReservation;
}) {
  const status = bookingStatusBadge(reservation.status);

  return (
    <article aria-labelledby="booking-title" className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="booking-title" className={sectionTitleClassName}>
          {reservation.reference
            ? `Booking ${reservation.reference}`
            : 'Hotel booking'}
        </h2>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <StatusNote reservation={reservation} />

      <StayPanel reservation={reservation} />
      <RoomsTable reservation={reservation} />

      <Panel title="Payment and refund">
        <Facts rows={paymentRows(reservation)} />
        {reservation.refund?.status === 'FAILED' && (
          <div className="mt-3">
            <Notice tone="danger">
              The refund could not be sent. Please contact support and quote
              your booking reference.
            </Notice>
          </div>
        )}
      </Panel>

      {canCancel(reservation) && (
        <Panel title="Cancel this booking">
          <p className="mb-3">
            You will see the refund the hotel&apos;s policy gives before
            anything is cancelled.
          </p>
          <CancelReservation reservation={reservation} />
        </Panel>
      )}

      <p>
        <Link href="/hotels/bookings" className={linkClassName}>
          Back to my hotel bookings
        </Link>
      </p>
    </article>
  );
}
