import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import { bookingStatusBadge } from '@/lib/format';
import {
  ADMIN_BOOKING_STATUSES,
  type AdminBookingFilters as Filters,
} from '@/lib/types/admin-bookings';

/**
 * ACC-17: filter every booking by type (flight or hotel), status and a date
 * range on the start date (departure or check-in). A plain GET form, so the
 * filters live in the URL and the server does the filtering. Changing a filter
 * starts again at page 1. `rangeError` is shown under the "To" field.
 */
export function BookingFilters({
  filters,
  rangeError,
}: {
  filters: Omit<Filters, 'page'>;
  rangeError?: string;
}) {
  return (
    <form
      method="get"
      action="/admin/bookings"
      className="mb-4 flex flex-wrap items-start gap-3"
    >
      <label className="flex flex-col text-sm font-medium text-ink">
        Type
        <select
          name="type"
          defaultValue={filters.type ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">Flights and hotels</option>
          <option value="flight">Flights</option>
          <option value="hotel">Hotels</option>
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        Status
        <select
          name="status"
          defaultValue={filters.status ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">All statuses</option>
          {ADMIN_BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {bookingStatusBadge(s).label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        Starts from
        <input
          type="date"
          name="from"
          defaultValue={filters.from ?? ''}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <div className="flex flex-col">
        <label className="flex flex-col text-sm font-medium text-ink">
          Starts until
          <input
            type="date"
            name="to"
            defaultValue={filters.to ?? ''}
            min={filters.from}
            aria-invalid={rangeError ? true : undefined}
            aria-describedby={rangeError ? 'bookings-to-error' : undefined}
            className={`${fieldInputClassName} mt-1`}
          />
        </label>
        {rangeError && (
          <p id="bookings-to-error" role="alert" className="mt-1 text-xs text-danger">
            {rangeError}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3 self-end">
        <Button type="submit">Apply</Button>
        <Link
          href="/admin/bookings"
          className="text-sm text-brand-700 hover:underline"
        >
          Clear
        </Link>
      </div>
    </form>
  );
}
