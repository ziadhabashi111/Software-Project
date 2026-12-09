import { LoadFailed } from '@/components/hotel-bookings/LoadFailed';
import { pageTitleClassName } from '@/components/hotel-bookings/Parts';
import { ReservationDetails } from '@/components/hotel-bookings/ReservationDetails';
import {
  getMyHotelReservation,
  loadForPage,
} from '@/lib/api/hotel-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Hotel booking',
  noindex: true,
});

/**
 * Booking details and, once Confirmed, the confirmation page (HTL-17, HTL-20,
 * HTL-21). Dynamic SSR: the viewer's own reservation, read with their cookies.
 */
export default async function HotelBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadForPage(() => getMyHotelReservation(id));

  return (
    <main>
      <h1 className={pageTitleClassName}>My hotel bookings</h1>
      {loaded.ok ? (
        <ReservationDetails reservation={loaded.data} />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
