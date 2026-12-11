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
    <article className="flex h-full gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-brand-400">
      {/* A calendar leaf with the trip's length; the text below says it too. */}
      <div
        aria-hidden="true"
        className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-md border-t-8 border-signal bg-brand-900 text-white"
      >
        <span className="font-display text-xl font-bold leading-none">
          {itinerary.dayCount}
        </span>
        <span className="mt-0.5 text-xs">{itinerary.dayCount === 1 ? 'day' : 'days'}</span>
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-ink">
          <Link
            href={`/itineraries/public/${itinerary.id}`}
            className="hover:text-brand-700 hover:underline"
          >
            {itinerary.title}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {itinerary.dayCount} {itinerary.dayCount === 1 ? 'day' : 'days'} in{' '}
          {itinerary.countries.join(', ')}, from {formatDate(itinerary.startDate)}
        </p>
        <p className="mt-1 text-sm text-ink-muted">
          By{' '}
          <Link
            href={`/blog/authors/${itinerary.author.id}`}
            className="text-brand-700 hover:underline"
          >
            {itinerary.author.name}
          </Link>
        </p>
      </div>
    </article>
  );
}
