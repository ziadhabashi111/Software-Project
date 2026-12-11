import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDate } from '@/lib/format';
import type {
  FavouriteHotel,
  FavouriteItem,
  FavouriteItinerary,
} from '@/lib/types/favourites';
import { placeName } from './messages';
import { RemoveFavourite } from './RemoveFavourite';

/**
 * Simple cards for the favourites list (BON-02). The plan reuses Noureldin's
 * `<HotelCard>` and Ahmed's `<PublicItineraryCard>`; neither is merged yet,
 * so these stand in and can be swapped for them later.
 */

const titleLink = 'font-semibold text-brand-700 hover:underline';

function Card({
  children,
  action,
}: {
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 text-sm text-ink">{children}</div>
      <div className="shrink-0">{action}</div>
    </li>
  );
}

function HotelFavouriteCard({ hotel }: { hotel: FavouriteHotel }) {
  return (
    <Card
      action={<RemoveFavourite type="hotel" id={hotel.id} name={hotel.name} />}
    >
      <p className="text-xs font-medium uppercase text-ink-muted">Hotel</p>
      <Link href={`/hotels/${hotel.id}`} className={titleLink}>
        {hotel.name}
      </Link>
      <p className="mt-1 text-ink-muted">
        {placeName(hotel.city)}, {hotel.country} · {hotel.starClass}-star
      </p>
    </Card>
  );
}

function ItineraryFavouriteCard({
  itinerary,
}: {
  itinerary: FavouriteItinerary;
}) {
  return (
    <Card
      action={
        <RemoveFavourite
          type="itinerary"
          id={itinerary.id}
          name={itinerary.title}
        />
      }
    >
      <p className="text-xs font-medium uppercase text-ink-muted">Itinerary</p>
      <Link href={`/itineraries/public/${itinerary.id}`} className={titleLink}>
        {itinerary.title}
      </Link>
      <p className="mt-1 text-ink-muted">
        {itinerary.dayCount} day(s) from {formatDate(itinerary.startDate)}
        {itinerary.countries.length > 0
          ? ` · ${itinerary.countries.join(', ')}`
          : ''}{' '}
        · by {itinerary.author.name}
      </p>
    </Card>
  );
}

export function FavouriteCard({ item }: { item: FavouriteItem }) {
  return item.type === 'hotel' ? (
    <HotelFavouriteCard hotel={item.hotel} />
  ) : (
    <ItineraryFavouriteCard itinerary={item.itinerary} />
  );
}
