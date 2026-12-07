import type { Metadata } from 'next';
import { Checkout } from '@/components/flight-bookings/Checkout';

export const metadata: Metadata = {
  title: 'Review and pay',
  robots: { index: false },
};

/**
 * The held booking: policies, countdown and payment. The booking is loaded in
 * the browser for now, because the server cannot forward the auth cookies
 * until the shell's server API helper lands; then this becomes a server fetch.
 */
export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main>
      <h1>Book your flight</h1>
      <Checkout bookingId={id} />
    </main>
  );
}
