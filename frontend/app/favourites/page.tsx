import Link from 'next/link';
import { FavouriteCard } from '@/components/favourites/FavouriteCards';
import {
  FavouriteFilter,
  favouritesHref,
} from '@/components/favourites/FavouriteFilter';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listMyFavourites } from '@/lib/api/favourites.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';
import type { FavouriteType } from '@/lib/types/favourites';

export const metadata = pageMetadata({ title: 'My favourites', noindex: true });

const linkClassName = 'text-brand-700 hover:underline';

function typeFrom(
  value: string | string[] | undefined,
): FavouriteType | undefined {
  return value === 'hotel' || value === 'itinerary' ? value : undefined;
}

function pageFrom(value: string | string[] | undefined): number {
  const page = typeof value === 'string' ? Number(value) : 1;
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

const EMPTY: Record<'all' | FavouriteType, string> = {
  all: 'You have not saved any hotels or itineraries yet.',
  hotel: 'You have not saved any hotels yet.',
  itinerary: 'You have not saved any itineraries yet.',
};

/**
 * BON-02: my saved hotels and public itineraries (`?type=&page=`). Dynamic
 * SSR: the viewer's own list, read with their cookies on every request, so
 * an item that was hidden or deactivated meanwhile has already dropped off.
 * Removing runs in a small client component.
 */
export default async function FavouritesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[]; page?: string | string[] }>;
}) {
  const query = await searchParams;
  const type = typeFrom(query.type);
  const page = pageFrom(query.page);
  const loaded = await loadForPage(() => listMyFavourites(type, page));

  let body;
  if (!loaded.ok) {
    body =
      loaded.reason === 'session' ? (
        <SessionRefresh />
      ) : loaded.reason === 'forbidden' ? (
        <ErrorState
          title="You do not have access"
          message="Favourites are available to traveller accounts only."
        />
      ) : (
        <EmptyState title="We could not find this page of favourites" />
      );
  } else if (loaded.data.items.length === 0) {
    body = (
      <EmptyState
        title={
          loaded.data.total > 0
            ? 'There is nothing on this page'
            : EMPTY[type ?? 'all']
        }
        message={
          loaded.data.total > 0
            ? undefined
            : 'Save hotels and public itineraries from their pages to find them here.'
        }
        action={
          loaded.data.total > 0 ? (
            <Link href={favouritesHref(type)} className={linkClassName}>
              Go to the first page
            </Link>
          ) : (
            <span className="flex gap-4">
              <Link href="/hotels" className={linkClassName}>
                Find hotels
              </Link>
              <Link href="/itineraries/public" className={linkClassName}>
                Browse itineraries
              </Link>
            </span>
          )
        }
      />
    );
  } else {
    body = (
      <>
        <ul className="space-y-6">
          {loaded.data.items.map((item) => (
            <FavouriteCard key={`${item.type}-${item.id}`} item={item} />
          ))}
        </ul>
        <Pagination
          page={loaded.data.page}
          total={loaded.data.total}
          limit={loaded.data.limit}
          hrefForPage={(p) => favouritesHref(type, p)}
        />
      </>
    );
  }

  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold text-ink">My favourites</h1>
      {loaded.ok && (
        <>
          <p className="text-sm text-ink-muted">
            Hotels and itineraries that are no longer available are hidden from
            this list until they are available again.
          </p>
          <FavouriteFilter current={type} />
        </>
      )}
      {body}
    </main>
  );
}
