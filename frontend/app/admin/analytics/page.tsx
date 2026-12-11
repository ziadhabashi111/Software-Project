import { AnalyticsFilters } from '@/components/admin/AnalyticsFilters';
import { AnalyticsView } from '@/components/admin/AnalyticsView';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { getAnalytics } from '@/lib/api/analytics.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Analytics', noindex: true });

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const dateOf = (value: string | string[] | undefined) => {
  const one = Array.isArray(value) ? value[0] : value;
  return one && DATE_ONLY.test(one) ? one : undefined;
};

/**
 * /admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD (BON-01).
 * Dynamic SSR: the admin's own session decides everything, so it is read with
 * their cookies on every request. The period lives in the URL so refresh, back
 * and shared links keep it.
 */
export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const from = dateOf(params.from);
  const to = dateOf(params.to);

  const query = new URLSearchParams();
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  const text = query.toString();
  const here = text ? `/admin/analytics?${text}` : '/admin/analytics';

  const viewer = await requireRole(['admin'], here);
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  const loaded = await loadForPage(() => getAnalytics({ from, to }));
  if (!loaded.ok && loaded.reason === 'session') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Analytics</h1>
      <AnalyticsFilters filters={{ from, to }} />
      {loaded.ok ? (
        <AnalyticsView report={loaded.data} />
      ) : (
        <ErrorState
          title={
            loaded.reason === 'forbidden'
              ? 'You do not have access'
              : 'We could not load the analytics'
          }
          message={
            loaded.reason === 'forbidden'
              ? 'Only administrators can see the analytics.'
              : 'Check the dates and try again. The end date cannot be before the start date.'
          }
        />
      )}
    </main>
  );
}