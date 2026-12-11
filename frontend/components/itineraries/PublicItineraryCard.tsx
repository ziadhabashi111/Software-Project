import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { PublicItineraryListItem } from '@/lib/types/public-itineraries';

/**
 * A public itinerary in a list (ITN-21). Shared contract (architecture doc 6):
 * `<PublicItineraryCard itinerary />`, also reused by the favourites page.
 */
export function PublicItineraryCard({
  itinerary,
}: {
  itinerary: PublicItineraryListItem;
}) {
  return (
    <article className="rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold text-ink">
        <Link
          href={`/itineraries/public/${itinerary.id}`}
          className="hover:text-brand-700 hover:underline"
        >
          {itinerary.title}
        </Link>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {itinerary.dayCount} {itinerary.dayCount === 1 ? 'day' : 'days'} · from{' '}
        {formatDate(itinerary.startDate)} · {itinerary.countries.join(', ')}
      </p>
      <p className="mt-1 text-xs text-ink-muted">
        By{' '}
        <Link
          href={`/blog/authors/${itinerary.author.id}`}
          className="text-brand-700 hover:underline"
        >
          {itinerary.author.name}
        </Link>
      </p>
    </article>
  );
}
