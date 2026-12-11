import type { Paginated } from '@/lib/types/common';

/** The API returns at most 10 items per page (GEN-05); selectors need the whole list. */
const MAX_PAGES = 50;

/**
 * Reads every page of a small reference list (airports, cities, currencies)
 * and returns all items. The first page tells how many pages there are, so the
 * rest are fetched together. Use it only for lists a dropdown shows; real
 * lists stay paginated on the server.
 */
export async function allPages<T>(
  load: (page: number) => Promise<Paginated<T>>,
): Promise<T[]> {
  const first = await load(1);
  const pages = Math.min(Math.ceil(first.total / first.limit), MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) => load(index + 2)),
  );
  return [first, ...rest].flatMap((page) => page.items);
}
