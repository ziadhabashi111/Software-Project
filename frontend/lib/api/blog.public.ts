import type { Paginated } from '@/lib/types/common';
import type {
  AuthorPageView,
  PublicPostRow,
  PublicPostView,
} from '@/lib/types/blog';
import { isrGet, publicGet, queryString } from './public-content';

/** Anonymous blog reads for ISR and public search pages. Never reads cookies. */

/** BLG-02 (ISR): a published, visible post; null when it is not public. */
export function getPublishedPost(id: string): Promise<PublicPostView | null> {
  return isrGet<PublicPostView>(`/posts/${encodeURIComponent(id)}`);
}

/** BLG-12 (ISR): the author page, first page of posts and itineraries. */
export function getAuthor(id: string): Promise<AuthorPageView | null> {
  return isrGet<AuthorPageView>(`/authors/${encodeURIComponent(id)}`);
}

/** BLG-02, BLG-09 (dynamic SSR): browse, or search when there is a keyword. */
export function browsePosts(opts: {
  q?: string;
  tag?: string;
  page: number;
}): Promise<Paginated<PublicPostRow>> {
  if (opts.q) {
    return publicGet(`/posts/search${queryString({ q: opts.q, page: opts.page })}`);
  }
  return publicGet(`/posts${queryString({ tag: opts.tag, page: opts.page })}`);
}

/** BLG-08 (dynamic SSR): posts with a tag. */
export function postsWithTag(
  tag: string,
  page: number,
): Promise<Paginated<PublicPostRow>> {
  return publicGet(
    `/tags/${encodeURIComponent(tag)}/posts${queryString({ page })}`,
  );
}

/** Reads a positive page number from the URL, defaulting to 1. */
export function pageParam(value: string | string[] | undefined): number {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

/** Reads a single trimmed string from the URL. */
export function textParam(value: string | string[] | undefined): string | undefined {
  const text = (Array.isArray(value) ? value[0] : value)?.trim();
  return text ? text : undefined;
}
