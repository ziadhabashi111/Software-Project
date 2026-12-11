import { Column, DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime } from '@/lib/format';
import type { AuditLogRow } from '@/lib/types/admin-audit';
import { auditActionLabel } from './audit-labels';

function detailsText(details?: Record<string, unknown>): string {
  if (!details) return '—';
  const entries = Object.entries(details);
  if (entries.length === 0) return '—';
  return entries
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(', ');
}

const COLUMNS: Column<AuditLogRow>[] = [
  {
    header: 'When',
    cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span>,
  },
  { header: 'Action', cell: (r) => auditActionLabel(r.action) },
  {
    header: 'Admin',
    cell: (r) => (
      <span>
        {r.actor.name ?? r.actor.email ?? r.actor.id}
        {r.actor.name && r.actor.email && (
          <span className="block text-xs text-ink-muted">{r.actor.email}</span>
        )}
      </span>
    ),
  },
  {
    header: 'Target',
    cell: (r) => (
      <span>
        {r.targetType}
        {r.targetId && (
          <span className="block text-xs text-ink-muted">{r.targetId}</span>
        )}
      </span>
    ),
  },
  {
    header: 'Details',
    cell: (r) => (
      <span className="text-xs text-ink-muted">{detailsText(r.details)}</span>
    ),
  },
];

/** GEN-07: the audit trail as a table, newest first. */
export function AuditLogsTable({ rows }: { rows: AuditLogRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      keyFor={(r) => r.id}
      empty={
        <EmptyState
          title="No audit entries"
          message="No admin actions match these filters."
        />
      }
    />
  );
}
