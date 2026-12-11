import Link from 'next/link';
import { DeleteItineraryButton } from '@/components/itineraries/DeleteItineraryButton';
import { LoadFailed } from '@/components/itineraries/LoadFailed';
import { NewItineraryDialog } from '@/components/itineraries/NewItineraryDialog';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { listMyItineraries } from '@/lib/api/itineraries.server';
import { formatDate } from '@/lib/format';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'My itineraries', noindex: true });

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * /itineraries/mine?page=1 (ITN-01, ITN-05).
 * Dynamic SSR: the viewer's own itineraries, read with their cookies on every
 * request. The page lives in the URL so refresh and shared links work and the
 * server does the paging. Create and delete are client islands.
 */
export default async function MyItinerariesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  const loaded = await loadForPage(() => listMyItineraries(page));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-ink">My itineraries</h1>
        <NewItineraryDialog />
      </div>

      {!loaded.ok ? (
        <LoadFailed reason={loaded.reason} />
      ) : loaded.data.items.length === 0 ? (
        <EmptyState
          title="No itineraries yet"
          message="Plan your first trip: give it a title, the countries and a start date."
        />
      ) : (
        <>
          <ul className="space-y-3">
            {loaded.data.items.map((it) => (
              <li
                key={it.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/itineraries/mine/${it.id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {it.title}
                    </Link>
                    <Badge tone={it.visibility === 'public' ? 'success' : 'neutral'}>
                      {it.visibility === 'public' ? 'Public' : 'Private'}
                    </Badge>
                  </div>
                  <p className="text-sm text-ink-muted">
                    {it.countries.join(', ')} · Starts {formatDate(it.startDate)} ·{' '}
                    {it.dayCount} day{it.dayCount === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    href={`/itineraries/mine/${it.id}`}
                    className="text-sm text-brand-700 hover:underline"
                  >
                    Edit
                  </Link>
                  <DeleteItineraryButton
                    id={it.id}
                    title={it.title}
                    afterDelete="refresh"
                  />
                </div>
              </li>
            ))}
          </ul>

          <Pager
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
          />
        </>
      )}
    </main>
  );
}

/** Prev/next paging through the URL (server-driven). */
function Pager({
  page,
  total,
  limit,
}: {
  page: number;
  total: number;
  limit: number;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link
          href={`/itineraries/mine?page=${page - 1}`}
          className="text-brand-700 hover:underline"
        >
          ← Previous
        </Link>
      ) : (
        <span className="text-ink-muted">← Previous</span>
      )}
      <span className="text-ink-muted">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link
          href={`/itineraries/mine?page=${page + 1}`}
          className="text-brand-700 hover:underline"
        >
          Next →
        </Link>
      ) : (
        <span className="text-ink-muted">Next →</span>
      )}
    </nav>
  );
}
