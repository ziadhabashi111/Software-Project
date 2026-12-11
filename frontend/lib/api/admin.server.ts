import { serverApi } from '@/lib/api.server';
import type { CurrentUser, Paginated } from '@/lib/types/common';
import type {
  AccountFilters,
  ProviderSummary,
  ProviderType,
} from '@/lib/types/admin';

/** Admin reads made while rendering a page on the server. */

/** ACC-14: one page of accounts (10 per page), with search, role and status. */
export function listAccounts(
  filters: AccountFilters,
): Promise<Paginated<CurrentUser>> {
  const query = new URLSearchParams({ page: String(filters.page) });
  if (filters.search) query.set('search', filters.search);
  if (filters.role) query.set('role', filters.role);
  if (filters.status) query.set('status', filters.status);
  return serverApi<Paginated<CurrentUser>>(`/admin/accounts?${query}`);
}

/** The provider a moderator manages, or null when it cannot be read. */
export async function readProvider(
  type: ProviderType,
  id: string,
): Promise<ProviderSummary | null> {
  try {
    return await serverApi<ProviderSummary>(
      `/${type === 'airline' ? 'airlines' : 'hotels'}/${id}`,
    );
  } catch {
    return null;
  }
}
