import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import type { LoadFailure } from '@/lib/load.server';

/** What an itinerary page shows when its data could not be loaded (ITN-*). */
export function LoadFailed({ reason }: { reason: LoadFailure }) {
  if (reason === 'session') return <SessionRefresh />;
  if (reason === 'forbidden') {
    return (
      <ErrorState
        title="You do not have access"
        message="Itineraries are available to traveller accounts only."
      />
    );
  }
  return (
    <EmptyState
      title="We could not find this itinerary"
      message="It may have been deleted, or it belongs to another account."
      action={
        <Link href="/itineraries/mine" className="text-brand-700 hover:underline">
          My itineraries
        </Link>
      }
    />
  );
}
