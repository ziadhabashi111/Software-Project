'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function ReportsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Reports</h1>
      <ErrorState message="We could not load the reports. Nothing was changed." onRetry={reset} />
    </main>
  );
}
