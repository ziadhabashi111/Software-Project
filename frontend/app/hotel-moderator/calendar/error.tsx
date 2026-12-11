'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function CalendarError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Room status</h1>
      <ErrorState
        message="We could not load the room status. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
