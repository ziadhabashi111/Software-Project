import type { AuditAction } from '@/lib/types/admin-audit';

const LABELS: Record<AuditAction, string> = {
  ACCOUNT_SUSPENDED: 'Account suspended',
  ACCOUNT_REACTIVATED: 'Account reactivated',
  MODERATOR_CREATED: 'Moderator created',
  PASSWORD_RESET: 'Password reset',
  PROVIDER_DEACTIVATED: 'Provider deactivated',
  PROVIDER_REACTIVATED: 'Provider reactivated',
  CONTENT_HIDDEN: 'Content hidden',
  CONTENT_DELETED: 'Content deleted',
  REPORT_RESOLVED: 'Report resolved',
};

/** A human label for an audit action (GEN-07). */
export function auditActionLabel(action: AuditAction): string {
  return LABELS[action] ?? action;
}
