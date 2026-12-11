/** Types for the admin audit trail (GEN-07). Mirrors the backend AuditLogRow. */

export type AuditAction =
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_REACTIVATED'
  | 'MODERATOR_CREATED'
  | 'PASSWORD_RESET'
  | 'PROVIDER_DEACTIVATED'
  | 'PROVIDER_REACTIVATED'
  | 'CONTENT_HIDDEN'
  | 'CONTENT_DELETED'
  | 'REPORT_RESOLVED';

export const AUDIT_ACTIONS: AuditAction[] = [
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_REACTIVATED',
  'MODERATOR_CREATED',
  'PASSWORD_RESET',
  'PROVIDER_DEACTIVATED',
  'PROVIDER_REACTIVATED',
  'CONTENT_HIDDEN',
  'CONTENT_DELETED',
  'REPORT_RESOLVED',
];

/** Target kinds the backend records (GEN-07). */
export const AUDIT_TARGET_TYPES = [
  'user',
  'hotel',
  'airline',
  'post',
  'comment',
  'review',
  'itinerary',
  'report',
] as const;

export interface AuditLogRow {
  id: string;
  action: AuditAction;
  actor: { id: string; name?: string; email?: string };
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogFilters {
  action?: AuditAction;
  targetType?: string;
  from?: string;
  to?: string;
  page?: number;
}
