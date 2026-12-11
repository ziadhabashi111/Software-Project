import Link from 'next/link';
import {
  linkClassName,
  Notice,
  pageTitleClassName,
  sectionTitleClassName,
} from '@/components/flight-bookings/BookingParts';
import { ChangeFlight } from '@/components/flight-bookings/ChangeFlight';
import { LoadFailed } from '@/components/flight-bookings/LoadFailed';
import {
  BackToBooking,
  ChangeDateForm,
  segmentIndexFrom,
  segmentSummary,
  SegmentSwitch,
  segmentTitle,
} from '@/components/flight-bookings/ManageParts';
import { EmptyState } from '@/components/ui/EmptyState';
import { actionError } from '@/components/flight-bookings/api-error';
import { ApiRequestError } from '@/lib/api';
import {
  findChangeOptions,
  getMyFlightBooking,
  loadForPage,
} from '@/lib/api/flight-bookings.server';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Change flight', noindex: true });

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * FLT-27: other flights of the same airline, route and cabin for one flight
 * of my booking (`?segment=0|1&date=YYYY-MM-DD`). Dynamic SSR: the viewer's
 * own booking with their cookies, and a search that must be current on every
 * request. Choosing, the fare difference and payment run in ChangeFlight.
 */
export default async function ChangeFlightPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    segment?: string | string[];
    date?: string | string[];
  }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const loaded = await loadForPage(() => getMyFlightBooking(id));

  if (!loaded.ok) {
    return (
      <main>
        <h1 className={pageTitleClassName}>Change flight</h1>
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      </main>
    );
  }

  const booking = loaded.data;
  const index = segmentIndexFrom(query.segment, booking.segments.length);
  const segment = booking.segments[index];
  const date =
    typeof query.date === 'string' && DATE_ONLY.test(query.date)
      ? query.date
      : segment.departure.localDate;
  const path = `/flights/bookings/${id}/change`;
  const open =
    booking.status === 'CONFIRMED' && segment.flightStatus === 'Scheduled';

  let options: Awaited<ReturnType<typeof findChangeOptions>> | null = null;
  let searchError: string | null = null;
  if (open) {
    try {
      options = await findChangeOptions(booking, segment, date);
    } catch (error) {
      // A rejected search (for example a malformed date) is shown, not thrown.
      if (!(error instanceof ApiRequestError) || error.status !== 400) {
        throw error;
      }
      searchError = actionError(error);
    }
  }

  return (
    <main className="space-y-4">
      <h1 className={pageTitleClassName}>Change flight</h1>
      <SegmentSwitch booking={booking} current={index} path={path} />
      <h2 className={sectionTitleClassName}>
        {segmentTitle(index)}: {segmentSummary(segment)}
      </h2>

      {booking.status !== 'CONFIRMED' ? (
        <Notice tone="neutral">
          Only a confirmed booking can be changed. This booking is{' '}
          {booking.statusLabel.toLowerCase()}.
        </Notice>
      ) : segment.flightStatus !== 'Scheduled' ? (
        <Notice tone="neutral">
          This flight is {segment.flightStatus.toLowerCase()}, so it can no
          longer be changed.
        </Notice>
      ) : (
        <>
          <p className="text-sm text-ink">
            You can move to another {segment.airline.name} flight on the same
            route in {segment.cabinClass}. A cheaper fare is refunded to your
            card; a dearer one asks you to pay the difference.
          </p>
          <ChangeDateForm path={path} segment={index} date={date} />
          {searchError && <Notice tone="danger">{searchError}</Notice>}
          {options && options.flights.length === 0 && (
            <EmptyState
              title={`No other ${segment.airline.name} flights on ${formatDate(date)}`}
              message="Only flights with enough seats for all your passengers are listed. Try another date."
            />
          )}
          {options && options.flights.length > 0 && (
            <ChangeFlight
              bookingId={booking.id}
              segmentIndex={index}
              cabinClass={segment.cabinClass}
              flights={options.flights}
            />
          )}
          {options?.truncated && (
            <Notice tone="info">
              Many flights fly this route that day, so only the first ones are
              listed.{' '}
              <Link href="/flights" className={linkClassName}>
                Search all flights
              </Link>
            </Notice>
          )}
        </>
      )}

      <BackToBooking bookingId={booking.id} />
    </main>
  );
}
