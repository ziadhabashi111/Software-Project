'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function BlogError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Travel blog</h1>
      <ErrorState
        message="We could not load this page. Nothing was changed."
        onRetry={reset}
      />
    </main>
  );
}
