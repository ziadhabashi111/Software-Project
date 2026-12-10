'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function ReviewError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Review your stay</h1>
      <ErrorState
        message="We could not load the reviews. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
