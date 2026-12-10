import { redirect } from 'next/navigation';
import { Checkout } from '@/components/hotel-bookings/Checkout';
import { LoadFailed } from '@/components/hotel-bookings/LoadFailed';
import { pageTitleClassName } from '@/components/hotel-bookings/Parts';
import {
  getHotelBookingPolicies,
  getMyHotelReservation,
  loadForPage,
} from '@/lib/api/hotel-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Review and pay',
  noindex: true,
});

/**
 * The held reservation: countdown, policies and payment (HTL-18, PAY-02).
 * Dynamic SSR: it is the viewer's own reservation, read with their cookies on
 * every request. An already paid reservation goes straight to its details.
 */
export default async function HotelCheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadForPage(() =>
    Promise.all([getMyHotelReservation(id), getHotelBookingPolicies(id)]),
  );
  if (loaded.ok) {
    const { status } = loaded.data[0];
    if (status === 'CONFIRMED' || status === 'COMPLETED') {
      redirect(`/hotels/bookings/${id}`);
    }
  }

  return (
    <main>
      <h1 className={pageTitleClassName}>Book your hotel</h1>
      {loaded.ok ? (
        <Checkout reservation={loaded.data[0]} policies={loaded.data[1]} />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
