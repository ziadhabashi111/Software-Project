import { HotelCard } from '@/components/hotels/HotelCard';
import { PublicItineraryCard } from '@/components/itineraries/PublicItineraryCard';
import type { FavouriteItem } from '@/lib/types/favourites';
import { RemoveFavourite } from './RemoveFavourite';

/**
 * One saved item (BON-02): the shared list card (`HotelCard` from hotels,
 * `PublicItineraryCard` from public itineraries) with a remove button.
 */
export function FavouriteCard({ item }: { item: FavouriteItem }) {
  return (
    <li className="space-y-2">
      {item.type === 'hotel' ? (
        <HotelCard hotel={item.hotel} />
      ) : (
        <PublicItineraryCard itinerary={item.itinerary} />
      )}
      <div className="flex justify-end">
        <RemoveFavourite
          type={item.type}
          id={item.id}
          name={item.type === 'hotel' ? item.hotel.name : item.itinerary.title}
        />
      </div>
    </li>
  );
}
