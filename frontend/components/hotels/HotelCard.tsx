import Link from 'next/link';
import { formatMoney } from '@/lib/format';
import { HOTEL_PRICE_CURRENCY } from '@/lib/types/hotel-bookings';
import type { HotelSummary, Stay } from '@/lib/types/hotels';
import { HotelRatingLine } from './HotelRatingLine';
import { placeLabel } from './place';
import { hotelHref } from './search-params';

const AMENITIES_SHOWN = 4;

/**
 * One hotel in a list (HTL-11). Shared: search results, itinerary suggestions
 * and favourites. With `stay`, the link keeps the dates; the price and free
 * rooms show only when the hotel came from a search for dates.
 */
export function HotelCard({
  hotel,
  stay,
}: {
  hotel: HotelSummary;
  stay?: Stay;
}) {
  const extra = hotel.amenities.length - AMENITIES_SHOWN;
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface sm:flex-row">
      {hotel.photo ? (
        // Uploads are served by the API at a configurable address, not by Next.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={hotel.photo}
          alt={`Photo of ${hotel.name}`}
          className="h-44 w-full shrink-0 object-cover sm:h-auto sm:w-56"
        />
      ) : (
        <div className="flex h-24 w-full shrink-0 items-center justify-center bg-surface-muted text-sm text-ink-muted sm:h-auto sm:w-56">
          No photo
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h3 className="text-lg font-semibold">
            <Link
              href={hotelHref(hotel.id, stay)}
              className="text-brand-700 hover:underline"
            >
              {hotel.name}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">
            {hotel.starClass}-star hotel · {placeLabel(hotel)}
          </p>
          <p className="text-sm text-ink-muted">{hotel.address}</p>
          <HotelRatingLine rating={hotel.rating} />
          {hotel.amenities.length > 0 && (
            <p className="text-sm text-ink">
              {hotel.amenities.slice(0, AMENITIES_SHOWN).join(' · ')}
              {extra > 0 && ` · ${extra} more`}
            </p>
          )}
        </div>
        {hotel.pricePerNight !== undefined && (
          <div className="shrink-0 sm:text-right">
            <p className="text-xs text-ink-muted">Rooms from</p>
            <p className="text-xl font-semibold text-ink">
              {formatMoney(hotel.pricePerNight, HOTEL_PRICE_CURRENCY)}
            </p>
            <p className="text-xs text-ink-muted">per night</p>
            {hotel.freeRooms !== undefined && (
              <p className="mt-2 text-sm text-ink">
                {hotel.freeRooms} {hotel.freeRooms === 1 ? 'room' : 'rooms'} free
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
