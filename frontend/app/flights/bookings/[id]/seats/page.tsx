import { LoadFailed } from '@/components/flight-bookings/LoadFailed';
import {
  BackToBooking,
  segmentIndexFrom,
  segmentSummary,
  SegmentSwitch,
  segmentTitle,
} from '@/components/flight-bookings/ManageParts';
import {
  Notice,
  pageTitleClassName,
  sectionTitleClassName,
} from '@/components/flight-bookings/BookingParts';
import { SeatPicker } from '@/components/flight-bookings/SeatPicker';
import {
  getMyFlightBooking,
  getSeatMap,
  loadForPage,
} from '@/lib/api/flight-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Choose seats', noindex: true });

/**
 * FLT-28: the seat map of one flight of my booking (`?segment=0|1`).
 * Dynamic SSR: the viewer's own booking, read with their cookies, and a seat
 * map that must be current on every request. Picking runs in SeatPicker.
 */
export default async function ChooseSeatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ segment?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const loaded = await loadForPage(() => getMyFlightBooking(id));

  if (!loaded.ok) {
    return (
      <main>
        <h1 className={pageTitleClassName}>Choose seats</h1>
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      </main>
    );
  }

  const booking = loaded.data;
  const index = segmentIndexFrom(query.segment, booking.segments.length);
  const segment = booking.segments[index];
  const open =
    booking.status === 'CONFIRMED' && segment.flightStatus === 'Scheduled';
  const seatMap = open
    ? await loadForPage(() => getSeatMap(segment.flightId, segment.cabinClass))
    : null;
  const passengers = booking.passengers.flatMap((p, i) =>
    p.type === 'infant'
      ? []
      : [{ index: i, fullName: p.fullName, seat: p.seats[index] ?? null }],
  );
  const hasInfants = passengers.length < booking.passengers.length;

  return (
    <main className="space-y-4">
      <h1 className={pageTitleClassName}>Choose seats</h1>
      <SegmentSwitch
        booking={booking}
        current={index}
        path={`/flights/bookings/${id}/seats`}
      />
      <h2 className={sectionTitleClassName}>
        {segmentTitle(index)}: {segmentSummary(segment)}
      </h2>

      {booking.status !== 'CONFIRMED' ? (
        <Notice tone="neutral">
          Seats can be chosen only for a confirmed booking. This booking is{' '}
          {booking.statusLabel.toLowerCase()}.
        </Notice>
      ) : segment.flightStatus !== 'Scheduled' ? (
        <Notice tone="neutral">
          Seats can no longer be changed: this flight is{' '}
          {segment.flightStatus.toLowerCase()}.
        </Notice>
      ) : seatMap && !seatMap.ok ? (
        seatMap.reason === 'session' ? (
          <LoadFailed reason="session" />
        ) : (
          <Notice tone="warning">
            The seat map of this flight is not available right now.
          </Notice>
        )
      ) : seatMap?.ok ? (
        <>
          {hasInfants && (
            <Notice tone="info">
              Infants sit on an adult&apos;s lap and have no seat of their own.
            </Notice>
          )}
          <SeatPicker
            bookingId={booking.id}
            segmentIndex={index}
            passengers={passengers}
            seatMap={seatMap.data}
          />
        </>
      ) : null}

      <BackToBooking bookingId={booking.id} />
    </main>
  );
}
