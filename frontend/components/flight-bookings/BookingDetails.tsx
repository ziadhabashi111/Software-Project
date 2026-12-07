'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  downloadFlightETicket,
  getFlightBooking,
} from '@/lib/api/flight-bookings';
import type { FlightBooking } from '@/lib/types/flight-bookings';
import { readApiError } from './api-error';
import {
  passengerTypeLabel,
  PolicyList,
  PriceBreakdown,
  SegmentCard,
  TableScroll,
} from './BookingParts';
import { CancelBooking } from './CancelBooking';
import { dateTime, money, moneyStatus } from './format';
import { LoadProblem } from './LoadProblem';
import { useLoad } from './useLoad';

/** Saves a file the browser already holds. */
function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ETicket({ booking }: { booking: FlightBooking }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const { blob } = await downloadFlightETicket(booking.id);
      save(blob, `e-ticket-${booking.reference ?? booking.id}.pdf`);
    } catch (caught) {
      setError(readApiError(caught).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <p>
      <button type="button" onClick={download} disabled={busy}>
        {busy ? 'Preparing your e-ticket...' : 'Download e-ticket (PDF)'}
      </button>{' '}
      {error && <span role="alert">{error}</span>}
    </p>
  );
}

function StatusNote({ booking }: { booking: FlightBooking }) {
  switch (booking.status) {
    case 'PENDING_PAYMENT':
      return (
        <p>
          This booking is not paid yet. Your seats are held until{' '}
          {dateTime(booking.holdExpiresAt)}.{' '}
          <Link href={`/flights/book/${booking.id}`}>Continue to payment</Link>
        </p>
      );
    case 'CONFIRMED':
      return (
        <p>
          Your booking is confirmed
          {booking.confirmedAt ? ` (${dateTime(booking.confirmedAt)})` : ''}.
          Keep your booking reference for check-in.
        </p>
      );
    case 'COMPLETED':
      return <p>This trip is completed.</p>;
    case 'EXPIRED':
      return (
        <p>
          The payment time ran out, so the seats were released and nothing was
          charged. <Link href="/flights">Search flights again</Link>
        </p>
      );
    case 'CANCELLED':
      return (
        <p>
          {booking.cancelledBy === 'airline'
            ? 'The airline cancelled this flight.'
            : 'You cancelled this booking.'}{' '}
          {booking.cancelledAt
            ? `Cancelled on ${dateTime(booking.cancelledAt)}.`
            : ''}
        </p>
      );
  }
}

/**
 * FLT-23, FLT-25, FLT-26: one booking with its flights, passengers, price,
 * payment and refund status, the e-ticket and the cancel action. For a
 * Confirmed booking this is also the confirmation page.
 */
export function BookingDetails({ bookingId }: { bookingId: string }) {
  const { result, reload, set } = useLoad(bookingId, () =>
    getFlightBooking(bookingId),
  );
  const [notice, setNotice] = useState<string | null>(null);

  if (result.state === 'loading') {
    return <p aria-busy="true">Loading your booking...</p>;
  }
  if (result.state === 'error') {
    return (
      <LoadProblem
        error={result.error}
        returnTo={`/flights/bookings/${bookingId}`}
        onRetry={reload}
      />
    );
  }

  const booking = result.data;
  const hasTicket =
    booking.status === 'CONFIRMED' || booking.status === 'COMPLETED';

  return (
    <article aria-labelledby="booking-title">
      <h2 id="booking-title">
        {booking.reference ? `Booking ${booking.reference}` : 'Flight booking'}
      </h2>
      <p>
        Status: <strong>{booking.statusLabel}</strong>
      </p>
      {notice && <p role="status">{notice}</p>}
      <StatusNote booking={booking} />
      {hasTicket && <ETicket booking={booking} />}

      {booking.segments.map((segment, i) => (
        <SegmentCard
          key={segment.flightId}
          title={i === 0 ? 'Outbound' : 'Return'}
          segment={segment}
          currency={booking.currency}
        />
      ))}

      <TableScroll label="Passengers">
        <table>
          <caption>Passengers</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col">Date of birth</th>
              <th scope="col">Passport or ID</th>
              <th scope="col">Extra bags</th>
              <th scope="col">Seat</th>
              <th scope="col">Fare</th>
              <th scope="col">Baggage fee</th>
            </tr>
          </thead>
          <tbody>
            {booking.passengers.map((p, i) => (
              <tr key={i}>
                <td>{p.fullName}</td>
                <td>{passengerTypeLabel(p.type)}</td>
                <td>{p.dateOfBirth}</td>
                <td>{p.documentNumber}</td>
                <td>
                  {p.extraBags > 0
                    ? `${p.extraBags} x ${p.extraBagWeightKg ?? '-'} kg`
                    : 'None'}
                </td>
                <td>
                  {p.type === 'infant'
                    ? 'No seat'
                    : p.seats.map((seat) => seat ?? 'Not chosen').join(' / ')}
                </td>
                <td>{money(p.fare, booking.currency)}</td>
                <td>{money(p.baggageFee, booking.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>

      <PriceBreakdown price={booking.price} currency={booking.currency} />

      <section aria-labelledby="payment-title">
        <h3 id="payment-title">Payment and refund</h3>
        <dl>
          <dt>Payment status</dt>
          <dd>
            {booking.payment ? moneyStatus(booking.payment.status) : 'Not paid'}
          </dd>
          {booking.payment && (
            <>
              <dt>Amount paid</dt>
              <dd>
                {money(
                  booking.payment.amount,
                  booking.payment.currency ?? booking.currency,
                )}
              </dd>
            </>
          )}
          {booking.refund && (
            <>
              <dt>Refund status</dt>
              <dd>{moneyStatus(booking.refund.status)}</dd>
              <dt>Refund amount</dt>
              <dd>
                {money(booking.refund.amount, booking.refund.currency)} (
                {booking.refund.percent}%)
              </dd>
              {booking.refund.status === 'FAILED' && (
                <>
                  <dt>Refund problem</dt>
                  <dd>
                    The refund could not be sent. Please contact support and
                    quote your booking reference.
                  </dd>
                </>
              )}
            </>
          )}
        </dl>
      </section>

      <PolicyList policies={booking.policies} currency={booking.currency} />

      {booking.cancellation && (
        <section aria-labelledby="cancel-section-title">
          <h3 id="cancel-section-title">Cancel this booking</h3>
          <p>
            Cancelling now would refund{' '}
            {money(booking.cancellation.refundAmount, booking.currency)} (
            {booking.cancellation.refundPercent}%).
          </p>
          <CancelBooking
            booking={booking}
            onCancelled={(cancelled) => {
              setNotice(cancelled.message);
              if (cancelled.booking) set(cancelled.booking);
              else reload();
            }}
          />
        </section>
      )}

      <p>
        <Link href="/flights/bookings">Back to my flight bookings</Link>
      </p>
    </article>
  );
}
