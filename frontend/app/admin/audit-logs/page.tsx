import { AuditLogFilters } from '@/components/admin/AuditLogFilters';
import { AuditLogsTable } from '@/components/admin/AuditLogsTable';
import { Pagination } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listAuditLogs } from '@/lib/api/admin-audit.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';
import { AUDIT_ACTIONS, type AuditAction } from '@/lib/types/admin-audit';

export const metadata = pageMetadata({ title: 'Audit logs', noindex: true });

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * /admin/audit-logs?action=&targetType=&from=&to=&page= (GEN-07).
 * Dynamic SSR: admin-only, read with the admin's cookies on every request. The
 * server filters and pages (10 a page); the filters live in the URL so refresh,
 * back and shared links keep them.
 */
export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const action = AUDIT_ACTIONS.find((a) => a === first(params.action)) as
    | AuditAction
    | undefined;
  const targetType = first(params.targetType)?.trim() || undefined;
  const from = DATE.test(first(params.from) ?? '') ? first(params.from) : undefined;
  const to = DATE.test(first(params.to) ?? '') ? first(params.to) : undefined;
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const query = (forPage: number) => {
    const q = new URLSearchParams();
    if (action) q.set('action', action);
    if (targetType) q.set('targetType', targetType);
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    if (forPage > 1) q.set('page', String(forPage));
    const text = q.toString();
    return text ? `/admin/audit-logs?${text}` : '/admin/audit-logs';
  };

  const viewer = await requireRole(['admin'], query(page));
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  const loaded = await loadForPage(() =>
    listAuditLogs({ action, targetType, from, to, page }),
  );
  if (!loaded.ok && loaded.reason === 'session') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Audit logs</h1>
      <AuditLogFilters filters={{ action, targetType, from, to }} />
      {loaded.ok ? (
        <>
          <p className="mb-2 text-sm text-ink-muted">
            {loaded.data.total} entr{loaded.data.total === 1 ? 'y' : 'ies'}
          </p>
          <AuditLogsTable rows={loaded.data.items} />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={query}
          />
        </>
      ) : (
        <ErrorState
          title={
            loaded.reason === 'forbidden'
              ? 'You do not have access'
              : 'We could not load the audit logs'
          }
          message={
            loaded.reason === 'forbidden'
              ? 'Only administrators can view the audit trail.'
              : 'Check the filters and try again.'
          }
        />
      )}
    </main>
  );
}
