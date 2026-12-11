import { pageTitleClassName } from '@/components/blog/errors';
import { LoadFailed } from '@/components/blog/LoadFailed';
import { ReportsQueue } from '@/components/admin-reports/ReportsQueue';
import { Pagination } from '@/components/ui/DataTable';
import { pageParam } from '@/lib/api/blog.public';
import { listOpenReports, load } from '@/lib/api/blog.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Reports', noindex: true });

/**
 * /admin/reports?page= (GEN-09, GEN-10).
 * Dynamic SSR: the admin's queue of open reports, read with their cookies on
 * every request; the actions are a client component.
 */
export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const page = pageParam((await searchParams).page);
  await requireRole(['admin'], '/admin/reports');
  const loaded = await load(() => listOpenReports(page));

  return (
    <main>
      <h1 className={`${pageTitleClassName} mb-1`}>Reports</h1>
      <p className="mb-4 text-sm text-ink-muted">
        Open reports, newest first. Every action is recorded in the audit log.
      </p>
      {loaded.ok ? (
        <>
          <p className="mb-3 text-sm text-ink-muted">
            {loaded.data.total} open {loaded.data.total === 1 ? 'report' : 'reports'}
          </p>
          <ReportsQueue rows={loaded.data.items} />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={(n) => `/admin/reports?page=${n}`}
          />
        </>
      ) : (
        <LoadFailed
          reason={loaded.reason}
          forbiddenMessage="The reports queue is for administrators only."
          missingTitle="We could not load the reports"
          backHref="/admin/accounts"
          backLabel="Accounts"
        />
      )}
    </main>
  );
}
