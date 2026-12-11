'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function AdminBookingsError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Bookings</h1>
      <ErrorState
        message="We could not load the bookings. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
