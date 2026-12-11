import Link from 'next/link';
import { formatMoney } from '@/lib/format';
import { HOTEL_PRICE_CURRENCY } from '@/lib/types/hotel-bookings';
import type { HotelSummary, Stay } from '@/lib/types/hotels';
import { HotelRatingLine } from './HotelRatingLine';
import { placeLabel } from './place';
import { hotelHref } from './search-params';

const AMENITIES_SHOWN = 4;

/**
 * One hotel in a list (HTL-11), photo first. Shared: search results, itinerary
 * suggestions and favourites. With `stay`, the link keeps the dates; the price
 * and free rooms show only when the hotel came from a search for dates. The
 * whole card is the link's target, through the name's stretched ::after.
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
    <article className="group relative flex flex-col overflow-hidden rounded-lg bg-surface shadow-lift transition-transform duration-200 hover:-translate-y-1 sm:flex-row">
      <div className="aspect-3/2 shrink-0 overflow-hidden bg-brand-100 sm:aspect-auto sm:min-h-56 sm:w-2/5">
        {hotel.photo ? (
          // Uploads are served by the API at a configurable address, not by Next.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hotel.photo}
            alt={`Photo of ${hotel.name}`}
            width={600}
            height={400}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 sm:absolute sm:inset-y-0 sm:left-0 sm:w-2/5"
          />
        ) : (
          <div className="flex h-full min-h-40 items-center justify-center text-sm text-brand-800">
            No photo yet
          </div>
        )}
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col gap-4 bg-surface p-5">
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-xl font-bold">
            <Link
              href={hotelHref(hotel.id, stay)}
              className="text-ink after:absolute after:inset-0 group-hover:underline"
            >
              {hotel.name}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">
            {hotel.starClass}-star hotel in {placeLabel(hotel)}
          </p>
          <p className="text-sm text-ink-muted">{hotel.address}</p>
          <HotelRatingLine rating={hotel.rating} />
          {hotel.amenities.length > 0 && (
            <p className="text-sm text-ink">
              {hotel.amenities.slice(0, AMENITIES_SHOWN).join(', ')}
              {extra > 0 && ` and ${extra} more`}
            </p>
          )}
        </div>
        {hotel.pricePerNight !== undefined && (
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-border pt-3">
            {hotel.freeRooms !== undefined && (
              <p className="text-sm text-ink">
                {hotel.freeRooms} {hotel.freeRooms === 1 ? 'room' : 'rooms'}{' '}
                free
              </p>
            )}
            <p className="text-sm text-ink-muted">
              Rooms from{' '}
              <span className="font-display text-2xl font-bold tabular-nums text-ink">
                {formatMoney(hotel.pricePerNight, HOTEL_PRICE_CURRENCY)}
              </span>{' '}
              per night
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
