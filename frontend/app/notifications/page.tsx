import { NotificationsList } from '@/components/notifications/NotificationsList';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listMyNotifications } from '@/lib/api/notifications.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Notifications', noindex: true });

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const hrefForPage = (page: number) =>
  page > 1 ? `/notifications?page=${page}` : '/notifications';

/**
 * /notifications?page= (GEN-01). Every role may open it; each sees only their
 * own notifications. Dynamic SSR: read with the user's cookies on every
 * request. Marking as read is a client component that re-renders this page.
 */
export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = Number(first((await searchParams).page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const viewer = await requireRole(undefined, hrefForPage(page));
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  const loaded = await loadForPage(() => listMyNotifications(page));
  if (!loaded.ok && loaded.reason === 'session') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Notifications</h1>
      {!loaded.ok ? (
        <ErrorState
          title="We could not load your notifications"
          message="Please try again in a moment."
        />
      ) : loaded.data.items.length === 0 ? (
        <EmptyState
          title={page > 1 ? 'There are no notifications on this page.' : 'No notifications yet'}
          message={
            page > 1
              ? undefined
              : 'Booking confirmations, cancellations, refunds and flight changes will appear here.'
          }
        />
      ) : (
        <>
          <NotificationsList items={loaded.data.items} />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={hrefForPage}
          />
        </>
      )}
    </main>
  );
}
