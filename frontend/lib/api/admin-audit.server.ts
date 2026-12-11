import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type { AuditLogFilters, AuditLogRow } from '@/lib/types/admin-audit';

/** GEN-07: a page of the audit trail, newest first, read with admin cookies. */
export function listAuditLogs(
  filters: AuditLogFilters,
): Promise<Paginated<AuditLogRow>> {
  const q = new URLSearchParams();
  if (filters.action) q.set('action', filters.action);
  if (filters.targetType) q.set('targetType', filters.targetType);
  if (filters.from) q.set('from', filters.from);
  if (filters.to) q.set('to', filters.to);
  if (filters.page && filters.page > 1) q.set('page', String(filters.page));
  const text = q.toString();
  return serverApi<Paginated<AuditLogRow>>(
    `/admin/audit-logs${text ? `?${text}` : ''}`,
  );
}
