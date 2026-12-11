'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function HotelError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Hotel</h1>
      <ErrorState message="We could not load this hotel." onRetry={reset} />
    </main>
  );
}
