'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function FavouritesError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">My favourites</h1>
      <ErrorState
        message="We could not load your favourites. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
