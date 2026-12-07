import type { Metadata } from 'next';
import { BookingDetails } from '@/components/flight-bookings/BookingDetails';

export const metadata: Metadata = {
  title: 'Flight booking',
  robots: { index: false },
};

/** Booking details and, once Confirmed, the confirmation page (FLT-23, FLT-25, FLT-26). */
export default async function FlightBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main>
      <h1>My flight bookings</h1>
      <BookingDetails bookingId={id} />
    </main>
  );
}
