import { serverApi } from '@/lib/api.server';
import type {
  AnalyticsFilters,
  AnalyticsReport,
} from '@/lib/types/analytics';

/** BON-01: bookings and revenue per provider for a period (admin only). */
export function getAnalytics(
  filters: AnalyticsFilters,
): Promise<AnalyticsReport> {
  const query = new URLSearchParams();
  if (filters.from) query.set('from', filters.from);
  if (filters.to) query.set('to', filters.to);
  const text = query.toString();
  return serverApi<AnalyticsReport>(
    text ? `/admin/analytics?${text}` : '/admin/analytics',
  );
}