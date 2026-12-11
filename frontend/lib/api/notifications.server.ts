import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type { AppNotification } from '@/lib/types/notifications';

/** GEN-01: one page of my notifications (10), newest first, read with my cookies. */
export function listMyNotifications(
  page: number,
): Promise<Paginated<AppNotification>> {
  return serverApi<Paginated<AppNotification>>(
    `/notifications${page > 1 ? `?page=${page}` : ''}`,
  );
}
