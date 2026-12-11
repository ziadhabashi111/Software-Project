import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import type { LoadFailure } from '@/lib/api/blog.server';
import { linkClassName } from './errors';
import { SessionRetry } from './SessionRetry';

/** What a signed-in blog or admin page shows when its data could not load. */
export function LoadFailed({
  reason,
  forbiddenMessage = 'This page is for traveller accounts only.',
  missingTitle = 'We could not find this post',
  backHref = '/blog/mine',
  backLabel = 'My posts',
}: {
  reason: LoadFailure;
  forbiddenMessage?: string;
  missingTitle?: string;
  backHref?: string;
  backLabel?: string;
}) {
  if (reason === 'session') return <SessionRetry />;
  if (reason === 'forbidden') {
    return <ErrorState title="You do not have access" message={forbiddenMessage} />;
  }
  return (
    <EmptyState
      title={missingTitle}
      message="It may have been deleted, or it belongs to another account."
      action={
        <Link href={backHref} className={linkClassName}>
          {backLabel}
        </Link>
      }
    />
  );
}
