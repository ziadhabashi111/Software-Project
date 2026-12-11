'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function CreateProviderError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-semibold text-ink">Create airline or hotel</h1>
      <ErrorState
        message="We could not load this page. Nothing was created."
        onRetry={reset}
      />
    </main>
  );
}
