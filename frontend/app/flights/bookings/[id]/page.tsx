import { BookingDetails } from '@/components/flight-bookings/BookingDetails';
import { pageTitleClassName } from '@/components/flight-bookings/BookingParts';
import { LoadFailed } from '@/components/flight-bookings/LoadFailed';
import {
  getMyFlightBooking,
  loadForPage,
} from '@/lib/api/flight-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Flight booking',
  noindex: true,
});

/**
 * Booking details and, once Confirmed, the confirmation page (FLT-23, FLT-25,
 * FLT-26). Dynamic SSR: the viewer's own booking, read with their cookies.
 */
export default async function FlightBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadForPage(() => getMyFlightBooking(id));

  return (
    <main>
      <h1 className={pageTitleClassName}>My flight bookings</h1>
      {loaded.ok ? (
        <BookingDetails booking={loaded.data} />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
