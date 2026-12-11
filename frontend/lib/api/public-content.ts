import { API_URL, ApiRequestError, type ApiError } from '@/lib/api';

/** How long an ISR page may be stale before Next.js rebuilds it (architecture doc 5). */
export const PUBLIC_REVALIDATE_SECONDS = 60;

/**
 * Anonymous GET for ISR pages (published posts, author pages, public
 * itineraries). It never forwards cookies, so the page stays static and is
 * rebuilt at most every 60 seconds. Returns null when the backend answers 404
 * (or 400 for a malformed id): the page then calls `notFound()`, which is what
 * a hidden, private or deleted item must show.
 */
export async function isrGet<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}${path}`, {
    next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
  });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(res.status, body);
  }
  return (await res.json()) as T;
}

/**
 * Anonymous GET for public search pages rendered on every request (dynamic
 * SSR). No cookies: the result is the same for every visitor.
 */
export async function publicGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(res.status, body);
  }
  return (await res.json()) as T;
}

/** Builds a query string from defined, non-empty values only. */
export function queryString(
  params: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}
