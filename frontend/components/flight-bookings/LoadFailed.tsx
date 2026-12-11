import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import type { LoadFailure } from '@/lib/api/flight-bookings.server';
import { linkClassName } from './BookingParts';
import { SessionRefresh } from './SessionRefresh';

/** What a booking page shows when its data could not be loaded. */
export function LoadFailed({ reason }: { reason: LoadFailure }) {
  if (reason === 'session') return <SessionRefresh />;
  if (reason === 'forbidden') {
    return (
      <ErrorState
        title="You do not have access"
        message="Flight bookings are available to traveller accounts only."
      />
    );
  }
  return (
    <EmptyState
      title="We could not find this booking"
      message="It may have been removed, or it belongs to another account."
      action={
        <Link href="/flights/bookings" className={linkClassName}>
          My flight bookings
        </Link>
      }
    />
  );
}
