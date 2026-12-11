import { api } from '@/lib/api';
import type { ReportContentType } from '@/lib/types/blog';

export type ModerationMode = 'hide' | 'delete';

/** What `DELETE /admin/content/:type/:id` answers (GEN-10). */
export interface ContentModerationResult {
  type: ReportContentType;
  id: string;
  mode: ModerationMode;
}

/**
 * GEN-10: an admin hides (kept for its author and admins) or deletes any post,
 * comment, review or itinerary directly, without a report. Audited (GEN-07).
 */
export function moderateContent(
  type: ReportContentType,
  id: string,
  mode: ModerationMode,
): Promise<ContentModerationResult> {
  return api<ContentModerationResult>(
    `/admin/content/${type}/${id}?mode=${mode}`,
    { method: 'DELETE' },
  );
}
