'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { getAuthorPage } from '@/lib/api/blog';
import type { PublicItinerarySummary, PublicPostRow } from '@/lib/types/blog';
import { errorMessage } from './errors';
import { ItinerarySummaryCard } from './PostContent';
import { PostCards } from './PostList';

/**
 * Pages 2+ of an author's posts or public itineraries (BLG-12). The first
 * page is part of the static author page; the rest load here on demand from
 * the server's pagination, so the ISR page never needs search params.
 */
export function MoreFromAuthor({
  authorId,
  kind,
  total,
  limit,
}: {
  authorId: string;
  kind: 'posts' | 'itineraries';
  total: number;
  limit: number;
}) {
  const [posts, setPosts] = useState<PublicPostRow[]>([]);
  const [itineraries, setItineraries] = useState<PublicItinerarySummary[]>([]);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const shown = limit * page;
  if (shown >= total && posts.length === 0 && itineraries.length === 0) return null;

  async function onMore() {
    setBusy(true);
    setError(undefined);
    try {
      const next = page + 1;
      const data =
        kind === 'posts'
          ? await getAuthorPage(authorId, next, 1)
          : await getAuthorPage(authorId, 1, next);
      if (kind === 'posts') setPosts((c) => [...c, ...data.posts.items]);
      else setItineraries((c) => [...c, ...data.itineraries.items]);
      setPage(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      {kind === 'posts' && posts.length > 0 && <PostCards posts={posts} showAuthor={false} />}
      {kind === 'itineraries' &&
        itineraries.map((it) => <ItinerarySummaryCard key={it.id} itinerary={it} />)}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {shown < total && (
        <div>
          <Button variant="secondary" onClick={onMore} busy={busy}>
            Show more {kind === 'posts' ? 'posts' : 'itineraries'}
          </Button>
        </div>
      )}
    </div>
  );
}
