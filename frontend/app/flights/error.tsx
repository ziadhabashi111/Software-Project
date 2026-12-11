'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function FlightsError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Search flights</h1>
      <ErrorState
        message="We could not load flights right now. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
