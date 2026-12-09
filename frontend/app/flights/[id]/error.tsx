'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function FlightError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Flight</h1>
      <ErrorState
        message="We could not load this flight. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
