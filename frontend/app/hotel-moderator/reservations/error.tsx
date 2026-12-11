'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function ReservationsError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Reservations</h1>
      <ErrorState message="We could not load the reservations." onRetry={reset} />
    </main>
  );
}
