'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function BookingError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Book your flight</h1>
      <ErrorState
        message="We could not load this page. Your booking was not changed."
        onRetry={reset}
      />
    </main>
  );
}
