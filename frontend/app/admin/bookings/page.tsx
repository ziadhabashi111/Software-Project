import { BookingFilters } from '@/components/admin/BookingFilters';
import { BookingsTable } from '@/components/admin/BookingsTable';
import { Pagination } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listAdminBookings } from '@/lib/api/admin-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';
import {
  ADMIN_BOOKING_STATUSES,
  ADMIN_BOOKING_TYPES,
} from '@/lib/types/admin-bookings';

export const metadata = pageMetadata({ title: 'Bookings', noindex: true });

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * /admin/bookings?type=&status=&from=&to=&page= (ACC-17).
 * Dynamic SSR: admin-only, read with the admin's cookies on every request. The
 * server filters and pages (10 a page); the filters live in the URL so refresh,
 * back and shared links keep them. Read-only, so there is no client component.
 */
export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const type = ADMIN_BOOKING_TYPES.find((t) => t === first(params.type));
  const status = ADMIN_BOOKING_STATUSES.find((s) => s === first(params.status));
  const from = DATE.test(first(params.from) ?? '') ? first(params.from) : undefined;
  const to = DATE.test(first(params.to) ?? '') ? first(params.to) : undefined;
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  // The backend answers 400 for a range that ends before it starts; say so by
  // the field instead of asking.
  const rangeError =
    from && to && to < from
      ? 'The end date must not be before the start date.'
      : undefined;

  const query = (forPage: number) => {
    const q = new URLSearchParams();
    if (type) q.set('type', type);
    if (status) q.set('status', status);
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    if (forPage > 1) q.set('page', String(forPage));
    const text = q.toString();
    return text ? `/admin/bookings?${text}` : '/admin/bookings';
  };

  const viewer = await requireRole(['admin'], query(page));
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  const filters = { type, status, from, to };
  const loaded = rangeError
    ? null
    : await loadForPage(() => listAdminBookings({ ...filters, page }));
  if (loaded && !loaded.ok && loaded.reason === 'session') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Bookings</h1>
      <BookingFilters filters={filters} rangeError={rangeError} />
      {loaded === null ? null : loaded.ok ? (
        <>
          <p className="mb-2 text-sm text-ink-muted">
            {loaded.data.total} booking{loaded.data.total === 1 ? '' : 's'}
          </p>
          <BookingsTable
            rows={loaded.data.items}
            filtered={Boolean(type || status || from || to)}
          />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={query}
          />
        </>
      ) : (
        <ErrorState
          title={
            loaded.reason === 'forbidden'
              ? 'You do not have access'
              : 'We could not load the bookings'
          }
          message={
            loaded.reason === 'forbidden'
              ? 'Only administrators can see every booking.'
              : 'Check the filters and try again.'
          }
        />
      )}
    </main>
  );
}
