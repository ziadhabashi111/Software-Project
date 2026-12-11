'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function AvailabilityError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Availability and blocked dates</h1>
      <ErrorState
        message="We could not load your rooms. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
