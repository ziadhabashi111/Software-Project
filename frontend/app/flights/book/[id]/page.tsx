import { redirect } from 'next/navigation';
import { pageTitleClassName } from '@/components/flight-bookings/BookingParts';
import { Checkout } from '@/components/flight-bookings/Checkout';
import { LoadFailed } from '@/components/flight-bookings/LoadFailed';
import {
  getFlightBookingPolicies,
  getMyFlightBooking,
  loadForPage,
} from '@/lib/api/flight-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Review and pay',
  noindex: true,
});

/**
 * The held booking: countdown, policies and payment (FLT-22, PAY-02).
 * Dynamic SSR: it is the viewer's own booking, read with their cookies on
 * every request. An already paid booking goes straight to its details.
 */
export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadForPage(() =>
    Promise.all([getMyFlightBooking(id), getFlightBookingPolicies(id)]),
  );
  if (loaded.ok) {
    const { status } = loaded.data[0];
    if (status === 'CONFIRMED' || status === 'COMPLETED') {
      redirect(`/flights/bookings/${id}`);
    }
  }

  return (
    <main>
      <h1 className={pageTitleClassName}>Book your flight</h1>
      {loaded.ok ? (
        <Checkout
          booking={loaded.data[0]}
          initiallyAccepted={loaded.data[1].accepted}
        />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
