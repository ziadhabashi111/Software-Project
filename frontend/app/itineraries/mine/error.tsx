'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function ItinerariesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <ErrorState
        title="Something went wrong"
        message="We could not load your itineraries. Please try again."
        onRetry={reset}
      />
    </main>
  );
}
