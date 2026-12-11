'use client';

import { ErrorState } from '@/components/ui/ErrorState';

export default function AuditLogsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <ErrorState
        title="Something went wrong"
        message="We could not load the audit logs. Please try again."
        onRetry={reset}
      />
    </main>
  );
}
