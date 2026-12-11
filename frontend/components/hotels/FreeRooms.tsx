import Link from 'next/link';
import { nightsLabel, roomLabel } from '@/components/hotel-bookings/Parts';
import { Button } from '@/components/ui/Button';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { formatDate, formatMoney } from '@/lib/format';
import {
  HOTEL_PRICE_CURRENCY,
  type AvailableRoom,
  type AvailableRooms,
} from '@/lib/types/hotel-bookings';
import { today } from './search-params';

const COLUMNS: Column<AvailableRoom>[] = [
  { header: 'Room', cell: roomLabel },
  { header: 'Beds', cell: (room) => room.beds },
  { header: 'Sleeps', cell: (room) => room.maxOccupancy },
  {
    header: 'Per night',
    cell: (room) => formatMoney(room.pricePerNight, HOTEL_PRICE_CURRENCY),
  },
  {
    header: 'Whole stay',
    cell: (room) => formatMoney(room.totalPrice, HOTEL_PRICE_CURRENCY),
  },
];

/**
 * HTL-15: choose dates and see the rooms free for the whole stay. The dates are
 * a plain GET form, so they live in the URL. Picking rooms and placing guests
 * happens on the booking page, which gets the hotel and the dates.
 */
export function FreeRooms({
  hotelId,
  checkIn,
  checkOut,
  available,
  errors,
  canBook,
}: {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  /** Null until valid dates are chosen. */
  available: AvailableRooms | null;
  errors: Record<string, string>;
  /** Guests and travellers book; moderators and admins only look. */
  canBook: boolean;
}) {
  const dateField = (
    name: 'checkIn' | 'checkOut',
    label: string,
    value: string,
  ) => (
    <FormField
      label={label}
      htmlFor={`stay-${name}`}
      error={errors[name]}
      required
    >
      <input
        id={`stay-${name}`}
        name={name}
        type="date"
        min={today()}
        defaultValue={value}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `stay-${name}-error` : undefined}
        className={fieldInputClassName}
      />
    </FormField>
  );
  return (
    <section aria-labelledby="rooms-title" className="space-y-3">
      <h2 id="rooms-title" className="text-lg font-semibold text-ink">
        Free rooms
      </h2>
      <form
        method="get"
        action={`/hotels/${hotelId}`}
        noValidate
        aria-label="Choose your dates"
        className="rounded-lg border border-border bg-surface p-4"
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          {dateField('checkIn', 'Check-in', checkIn)}
          {dateField('checkOut', 'Check-out', checkOut)}
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant={available ? 'secondary' : 'primary'}>
            {available ? 'Change dates' : 'Show free rooms'}
          </Button>
        </div>
      </form>
      {available && (
        <>
          <p className="text-sm text-ink-muted">
            {formatDate(available.checkIn)} to {formatDate(available.checkOut)},{' '}
            {nightsLabel(available.nights)}
          </p>
          <DataTable
            columns={COLUMNS}
            rows={available.rooms}
            keyFor={(room) => room.id}
            empty={
              <EmptyState
                title="No free rooms for these dates"
                message="Try other dates, or look for another hotel."
              />
            }
          />
          {canBook && available.rooms.length > 0 && (
            <p className="text-right">
              <Link
                href={`/hotels/book?${new URLSearchParams({
                  hotelId,
                  checkIn: available.checkIn,
                  checkOut: available.checkOut,
                })}`}
                className="inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Choose rooms and book
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}
