import Link from 'next/link';
import { AccountFilters } from '@/components/admin/AccountFilters';
import {
  AccountsTable,
  type AccountRow,
} from '@/components/admin/AccountsTable';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listAccounts, readProvider } from '@/lib/api/admin.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';
import type { ProviderType } from '@/lib/types/admin';
import type { Role, UserStatus } from '@/lib/types/common';

export const metadata = pageMetadata({ title: 'Accounts', noindex: true });

const ROLES: Role[] = ['user', 'airline_moderator', 'hotel_moderator', 'admin'];
const STATUSES: UserStatus[] = ['active', 'suspended', 'deactivated'];

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * /admin/accounts?search=&role=&status=&page= (ACC-14 to 17).
 * Dynamic SSR: the admin's own session decides everything, so it is read with
 * their cookies on every request. The server filters and pages (10 a page); the
 * filters live in the URL so refresh, back and shared links keep them. Actions
 * are client components that call the backend and then re-render this page.
 */
export default async function AdminAccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = first(params.search)?.trim() || undefined;
  const role = ROLES.find((r) => r === first(params.role));
  const status = STATUSES.find((s) => s === first(params.status));
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const query = (forPage: number) => {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (role) q.set('role', role);
    if (status) q.set('status', status);
    if (forPage > 1) q.set('page', String(forPage));
    const text = q.toString();
    return text ? `/admin/accounts?${text}` : '/admin/accounts';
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
    listAccounts({ search, role, status, page }),
  );
  if (!loaded.ok && loaded.reason === 'session') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  // A moderator row shows the provider they manage and whether it is active.
  let rows: AccountRow[] = [];
  if (loaded.ok) {
    rows = await Promise.all(
      loaded.data.items.map(async (account) => {
        const type: ProviderType | null =
          account.role === 'airline_moderator'
            ? 'airline'
            : account.role === 'hotel_moderator'
              ? 'hotel'
              : null;
        const provider =
          type && account.providerId
            ? await readProvider(type, account.providerId)
            : null;
        return { account, provider };
      }),
    );
  }

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-ink">Accounts</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/providers/new">
            <Button variant="secondary">Create airline or hotel</Button>
          </Link>
          <Link href="/admin/accounts/new">
            <Button>Create moderator</Button>
          </Link>
        </div>
      </div>
      <AccountFilters filters={{ search, role, status }} />
      {loaded.ok ? (
        <>
          <p className="mb-2 text-sm text-ink-muted">
            {loaded.data.total} account{loaded.data.total === 1 ? '' : 's'}
          </p>
          <AccountsTable rows={rows} />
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
              : 'We could not load the accounts'
          }
          message={
            loaded.reason === 'forbidden'
              ? 'Only administrators can manage accounts.'
              : 'Check the filters and try again.'
          }
        />
      )}
    </main>
  );
}
