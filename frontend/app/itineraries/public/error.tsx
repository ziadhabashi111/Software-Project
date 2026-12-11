'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function PublicItinerariesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Public itineraries</h1>
      <ErrorState message="We could not load itineraries. Please try again." onRetry={reset} />
    </main>
  );
}
