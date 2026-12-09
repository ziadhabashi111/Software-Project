'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function BookingsError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">
        My flight bookings
      </h1>
      <ErrorState
        message="We could not load your bookings. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
