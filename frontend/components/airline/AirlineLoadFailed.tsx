import Link from 'next/link';
import { SessionRefresh } from '@/components/flight-bookings/SessionRefresh';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import type { LoadFailure } from '@/lib/api/flight-bookings.server';

/** What an airline page shows when its data could not be loaded. */
export function AirlineLoadFailed({ reason }: { reason: LoadFailure }) {
  if (reason === 'session') return <SessionRefresh />;
  if (reason === 'forbidden') {
    return (
      <ErrorState
        title="You do not have access"
        message="This page is for the moderator of this airline."
      />
    );
  }
  return (
    <EmptyState
      title="We could not find this"
      message="It may have been removed, or it belongs to another airline."
      action={
        <Link href="/airline" className="text-brand-700 hover:underline">
          Airline dashboard
        </Link>
      }
    />
  );
}
