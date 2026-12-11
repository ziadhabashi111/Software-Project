import {
  CancellationPolicy,
  Facts,
  Panel,
} from '@/components/hotel-bookings/Parts';
import { Badge } from '@/components/ui/Badge';
import type { HotelDetails } from '@/lib/types/hotels';
import { HotelPhotos } from './HotelPhotos';
import { HotelRatingLine } from './HotelRatingLine';
import { placeLabel } from './place';

/** HTL-02: the hotel's profile, photos, amenities, check-in times and policy. */
export function HotelProfileView({ hotel }: { hotel: HotelDetails }) {
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-ink">{hotel.name}</h1>
          {!hotel.isActive && <Badge tone="warning">Deactivated</Badge>}
        </div>
        <p className="text-sm text-ink-muted">
          {hotel.starClass}-star hotel · {hotel.address}, {placeLabel(hotel)}
        </p>
        <HotelRatingLine rating={hotel.rating} />
      </header>
      <HotelPhotos name={hotel.name} photos={hotel.photos} />
      {hotel.description && (
        <p className="whitespace-pre-line text-ink">{hotel.description}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Amenities">
          {hotel.amenities.length === 0 ? (
            <p>This hotel has not listed its amenities.</p>
          ) : (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {hotel.amenities.map((amenity) => (
                <li key={amenity}>
                  <Badge tone="neutral">{amenity}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Times and cancellation">
          <div className="space-y-3">
            <Facts
              rows={[
                ['Check-in', `From ${hotel.checkInTime}`],
                ['Check-out', `By ${hotel.checkOutTime}`],
              ]}
            />
            <CancellationPolicy tiers={hotel.cancellationPolicy} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
