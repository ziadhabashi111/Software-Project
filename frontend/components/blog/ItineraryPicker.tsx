'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import { setPostItinerary } from '@/lib/api/blog';
import { listMyItineraries } from '@/lib/api/public-itineraries';
import { formatDate } from '@/lib/format';
import { revalidatePublic } from '@/lib/revalidate';
import type { LinkedItinerary, PostView } from '@/lib/types/blog';
import { errorMessage, sectionTitleClassName } from './errors';
import { ItinerarySummaryCard } from './PostContent';

type MyItinerary = Awaited<ReturnType<typeof listMyItineraries>>['items'][number];

/**
 * BLG-13 (bonus): link one of my public itineraries to this post, or remove
 * the link. Readers see the summary only while the itinerary stays public.
 */
export function ItineraryPicker({ post }: { post: PostView }) {
  const router = useRouter();
  const toast = useToast();
  const [linked, setLinked] = useState<LinkedItinerary | null>(post.itinerary);
  const [picking, setPicking] = useState(false);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<MyItinerary[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPage = useCallback((n: number) => {
    setState('loading');
    listMyItineraries(n)
      .then((data) => {
        setRows(data.items);
        setTotal(data.total);
        setPage(n);
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  useEffect(() => {
    if (picking) loadPage(1);
  }, [picking, loadPage]);

  async function choose(itineraryId: string | null) {
    setBusyId(itineraryId ?? 'remove');
    try {
      const updated = await setPostItinerary(post.id, itineraryId);
      setLinked(updated.itinerary);
      setPicking(false);
      if (updated.status === 'published') await revalidatePublic('post', post.id);
      toast.show(itineraryId ? 'Itinerary linked to the post.' : 'Itinerary link removed.', 'success');
      router.refresh();
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusyId(null);
    }
  }

  const pages = Math.max(1, Math.ceil(total / 10));

  return (
    <section aria-labelledby="itinerary-link-title" className="mt-6 rounded-lg border border-border bg-surface p-4 sm:p-6">
      <h2 id="itinerary-link-title" className={sectionTitleClassName}>
        Linked itinerary
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Optional. Readers of the post see a summary of one of your public itineraries.
      </p>
      <div className="mt-3">
        {linked ? (
          <div className="flex flex-col gap-2">
            <ItinerarySummaryCard itinerary={linked} />
            {!linked.isPublic && (
              <p className="text-sm text-warning">
                This itinerary is private or hidden now, so readers do not see it.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setPicking((p) => !p)}>
                {picking ? 'Close' : 'Change'}
              </Button>
              <Button variant="ghost" busy={busyId === 'remove'} onClick={() => void choose(null)}>
                Remove link
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => setPicking((p) => !p)}>
            {picking ? 'Close' : 'Link an itinerary'}
          </Button>
        )}
      </div>
      {picking && (
        <div className="mt-4">
          {state === 'loading' && <Loading label="Loading your itineraries…" />}
          {state === 'error' && (
            <ErrorState message="We could not load your itineraries." onRetry={() => loadPage(page)} />
          )}
          {state === 'ready' &&
            (rows.length === 0 ? (
              <EmptyState
                title="You have no itineraries yet"
                message="Create an itinerary and make it public to link it here."
              />
            ) : (
              <ul className="flex flex-col gap-2">
                {rows.map((it) => {
                  const isPublic = it.visibility === 'public';
                  return (
                    <li
                      key={it.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                    >
                      <div>
                        <p className="font-medium text-ink">{it.title}</p>
                        <p className="text-xs text-ink-muted">
                          {it.dayCount} {it.dayCount === 1 ? 'day' : 'days'} · from {formatDate(it.startDate)}
                        </p>
                      </div>
                      {isPublic ? (
                        <Button
                          variant="secondary"
                          busy={busyId === it.id}
                          disabled={linked?.id === it.id}
                          onClick={() => void choose(it.id)}
                        >
                          {linked?.id === it.id ? 'Linked' : 'Link'}
                        </Button>
                      ) : (
                        <span className="flex items-center gap-2 text-xs text-ink-muted">
                          <Badge tone="neutral">Private</Badge>
                          Make it public to link it
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ))}
          {state === 'ready' && pages > 1 && (
            <div className="mt-3 flex items-center justify-between text-sm">
              <Button variant="ghost" disabled={page <= 1} onClick={() => loadPage(page - 1)}>
                Previous
              </Button>
              <span className="text-ink-muted">
                Page {page} of {pages}
              </span>
              <Button variant="ghost" disabled={page >= pages} onClick={() => loadPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
