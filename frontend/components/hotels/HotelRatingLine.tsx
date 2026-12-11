import { Stars } from '@/components/hotel-bookings/Stars';
import type { HotelRating } from '@/lib/types/hotels';

/** The guests' average rating, or that there is none yet (HTL-24). */
export function HotelRatingLine({ rating }: { rating: HotelRating }) {
  if (rating.averageRating === null) {
    return <p className="text-sm text-ink-muted">No ratings yet</p>;
  }
  return (
    <p className="text-sm text-ink">
      <Stars rating={rating.averageRating} />{' '}
      <strong>{rating.averageRating.toFixed(1)}</strong>{' '}
      <span className="text-ink-muted">
        ({rating.ratingCount} {rating.ratingCount === 1 ? 'rating' : 'ratings'})
      </span>
    </p>
  );
}
