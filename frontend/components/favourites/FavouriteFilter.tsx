import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { FavouriteType } from '@/lib/types/favourites';

const FILTERS: { type: FavouriteType | undefined; label: string }[] = [
  { type: undefined, label: 'All' },
  { type: 'hotel', label: 'Hotels' },
  { type: 'itinerary', label: 'Itineraries' },
];

/** The URL for one page of one filter (GEN-14: the URL is the state). */
export function favouritesHref(
  type: FavouriteType | undefined,
  page = 1,
): string {
  const query = new URLSearchParams();
  if (type) query.set('type', type);
  if (page > 1) query.set('page', String(page));
  const search = query.toString();
  return search ? `/favourites?${search}` : '/favourites';
}

/** All / Hotels / Itineraries, filtered on the server. */
export function FavouriteFilter({
  current,
}: {
  current: FavouriteType | undefined;
}) {
  return (
    <nav aria-label="Filter favourites" className="flex flex-wrap gap-2">
      {FILTERS.map((filter) => (
        <Link
          key={filter.label}
          href={favouritesHref(filter.type)}
          aria-current={filter.type === current ? 'page' : undefined}
          className={cn(
            'rounded-md border px-3 py-2 text-sm font-medium',
            filter.type === current
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-border bg-surface text-ink hover:bg-surface-muted',
          )}
        >
          {filter.label}
        </Link>
      ))}
    </nav>
  );
}
