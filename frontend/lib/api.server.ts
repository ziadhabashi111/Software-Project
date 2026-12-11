import { cookies } from 'next/headers';
import { API_URL, ApiRequestError, type ApiError } from './api';

/**
 * GET from a server component (shell). `credentials: 'include'` does nothing on
 * the server, so we read the request cookies and forward them as a Cookie header.
 *
 * GET only, on purpose: every mutation and every auth call (login, logout,
 * refresh, register) runs in the browser with `api()`, because the backend
 * sets and rotates cookies in its response and a server call would swallow the
 * Set-Cookie. A 401 here means the access token expired; let the page catch it
 * and refresh in the browser rather than refreshing on the server.
 */
export async function serverApi<T>(
  path: string,
  init: Omit<RequestInit, 'method' | 'body'> = {},
): Promise<T> {
  const store = await cookies();
  const cookieHeader = store
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    method: 'GET',
    cache: 'no-store',
    headers: { Cookie: cookieHeader, ...init.headers },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
