'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function HotelModeratorError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">My hotel</h1>
      <ErrorState
        message="We could not load your hotel. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
