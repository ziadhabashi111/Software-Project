import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import type { LoadFailure } from '@/lib/load.server';

/** What a hotel moderator page shows when its data could not be loaded. */
export function LoadFailed({
  reason,
  what,
}: {
  reason: LoadFailure;
  what: string;
}) {
  if (reason === 'session') return <SessionRefresh />;
  if (reason === 'forbidden') {
    return (
      <ErrorState
        title="You do not have access"
        message="Only the moderator of this hotel can manage it."
      />
    );
  }
  return (
    <ErrorState
      title={`We could not find ${what}`}
      message="It may have been removed. Ask an administrator if this keeps happening."
    />
  );
}

/** A hotel moderator account that no hotel is linked to yet (ACC-13). */
export function NoHotel() {
  return (
    <EmptyState
      title="No hotel is linked to your account"
      message="An administrator links each hotel moderator to one hotel. Ask them to finish setting up your account."
    />
  );
}