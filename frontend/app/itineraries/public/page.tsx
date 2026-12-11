import { fieldMessages, pageTitleClassName } from '@/components/blog/errors';
import { PublicItineraryCard } from '@/components/itineraries/PublicItineraryCard';
import { PublicItinerarySearchForm } from '@/components/itineraries/PublicItinerarySearchForm';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ApiRequestError } from '@/lib/api';
import { pageParam, textParam } from '@/lib/api/blog.public';
import { searchPublicItineraries } from '@/lib/api/public-itineraries';
import { pageMetadata } from '@/lib/seo';
import type { Paginated } from '@/lib/types/common';
import type { PublicItineraryListItem } from '@/lib/types/public-itineraries';

export const metadata = pageMetadata({
  title: 'Public itineraries',
  description: 'Browse trip plans other travellers have shared, by country, city and length.',
  path: '/itineraries/public',
});

/**
 * /itineraries/public?q=&country=&city=&minDays=&maxDays=&page= (ITN-21).
 * Dynamic SSR: a search whose filters and page live in the URL, fetched on
 * every request. Anonymous: every visitor sees the same public itineraries.
 */
export default async function PublicItinerariesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = {
    q: textParam(params.q),
    country: textParam(params.country)?.toUpperCase(),
    city: textParam(params.city)?.toLowerCase(),
    minDays: textParam(params.minDays),
    maxDays: textParam(params.maxDays),
  };
  const page = pageParam(params.page);

  let data: Paginated<PublicItineraryListItem> | null = null;
  let invalid: { message: string; fields: Record<string, string> } | null = null;
  try {
    data = await searchPublicItineraries({ ...filters, page });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 400) {
      invalid = { message: error.message, fields: fieldMessages(error) };
    } else {
      throw error;
    }
  }

  const hrefForPage = (n: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) query.set(key, value);
    }
    query.set('page', String(n));
    return `/itineraries/public?${query}`;
  };

  const filtered = Object.values(filters).some(Boolean);

  return (
    <main>
      <h1 className={`${pageTitleClassName} mb-4`}>Public itineraries</h1>
      <PublicItinerarySearchForm
        key={JSON.stringify(filters)}
        initial={{
          q: filters.q ?? '',
          country: filters.country ?? '',
          city: filters.city ?? '',
          minDays: filters.minDays ?? '',
          maxDays: filters.maxDays ?? '',
        }}
        serverErrors={invalid?.fields}
      />
      <div className="mt-4">
        {invalid && (
          <ErrorState title="Check the filters" message={invalid.message} />
        )}
        {data &&
          (data.items.length === 0 ? (
            <EmptyState
              title={filtered ? 'No itineraries match' : 'No public itineraries yet'}
              message={
                filtered
                  ? 'Try fewer filters or another keyword.'
                  : 'When travellers make an itinerary public, it appears here.'
              }
            />
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-muted" aria-live="polite">
                {data.total} {data.total === 1 ? 'itinerary' : 'itineraries'}, newest first
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {data.items.map((it) => (
                  <PublicItineraryCard key={it.id} itinerary={it} />
                ))}
              </div>
            </>
          ))}
      </div>
      {data && (
        <Pagination
          page={data.page}
          total={data.total}
          limit={data.limit}
          hrefForPage={hrefForPage}
        />
      )}
    </main>
  );
}
