import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ItineraryNotFound() {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Itinerary not found</h1>
      <EmptyState
        title="This itinerary is not public"
        message="It may be private, removed, or the link is wrong."
        action={
          <Link href="/itineraries/public" className="text-brand-700 hover:underline">
            Browse public itineraries
          </Link>
        }
      />
    </main>
  );
}
