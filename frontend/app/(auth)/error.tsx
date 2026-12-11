'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function AuthError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-sm">
      <ErrorState
        title="Something went wrong"
        message="We could not load this page. Please try again."
        onRetry={reset}
      />
    </main>
  );
}
