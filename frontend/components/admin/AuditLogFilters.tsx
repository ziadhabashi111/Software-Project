import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import {
  AUDIT_ACTIONS,
  AUDIT_TARGET_TYPES,
  type AuditLogFilters as Filters,
} from '@/lib/types/admin-audit';
import { auditActionLabel } from './audit-labels';

/**
 * GEN-07: filter the audit trail by action, target type and date range. A
 * plain GET form, so the filters live in the URL (refresh, back and shared
 * links keep them) and the server does the filtering. Changing a filter
 * starts again at page 1.
 */
export function AuditLogFilters({
  filters,
}: {
  filters: Omit<Filters, 'page'>;
}) {
  return (
    <form
      method="get"
      action="/admin/audit-logs"
      className="mb-4 flex flex-wrap items-end gap-3"
    >
      <label className="flex flex-col text-sm font-medium text-ink">
        Action
        <select
          name="action"
          defaultValue={filters.action ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">All actions</option>
          {AUDIT_ACTIONS.map((a) => (
            <option key={a} value={a}>
              {auditActionLabel(a)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        Target type
        <select
          name="targetType"
          defaultValue={filters.targetType ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">All targets</option>
          {AUDIT_TARGET_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        From
        <input
          type="date"
          name="from"
          defaultValue={filters.from ?? ''}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        To
        <input
          type="date"
          name="to"
          defaultValue={filters.to ?? ''}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <Button type="submit">Apply</Button>
      <Link
        href="/admin/audit-logs"
        className="pb-2 text-sm text-brand-700 hover:underline"
      >
        Clear
      </Link>
    </form>
  );
}
