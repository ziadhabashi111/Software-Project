import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  AdminBookingFilters,
  AdminBookingRow,
} from '@/lib/types/admin-bookings';

/** ACC-17: a page of every flight and hotel booking, read with admin cookies. */
export function listAdminBookings(
  filters: AdminBookingFilters,
): Promise<Paginated<AdminBookingRow>> {
  const q = new URLSearchParams();
  if (filters.type) q.set('type', filters.type);
  if (filters.status) q.set('status', filters.status);
  if (filters.from) q.set('from', filters.from);
  if (filters.to) q.set('to', filters.to);
  if (filters.page && filters.page > 1) q.set('page', String(filters.page));
  const text = q.toString();
  return serverApi<Paginated<AdminBookingRow>>(
    `/admin/bookings${text ? `?${text}` : ''}`,
  );
}
