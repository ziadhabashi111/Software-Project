'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function ModeratorReviewsError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Guest reviews</h1>
      <ErrorState
        message="We could not load your hotel's reviews. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
