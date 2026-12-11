import { ApiRequestError } from './api';

/**
 * Why a server-rendered page could not load its data (shell, 3.3):
 * - `session`: the access token expired (401). Render `<SessionRefresh />`.
 * - `forbidden`: this role may not see it (403). Say so, do not show a blank page.
 * - `missing`: no such record, or it belongs to someone else (404, or a malformed id).
 */
export type LoadFailure = 'session' | 'forbidden' | 'missing';

export type Loaded<T> =
  { ok: true; data: T } | { ok: false; reason: LoadFailure };

/**
 * Runs a server read (`serverApi`) and turns the expected failures into a state
 * the page renders. Anything else (a 500, the network) is rethrown so the
 * route's `error.tsx` shows it.
 */
export async function loadForPage<T>(read: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await read() };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      if (error.status === 401) return { ok: false, reason: 'session' };
      if (error.status === 403) return { ok: false, reason: 'forbidden' };
      if (error.status === 404 || error.status === 400) {
        return { ok: false, reason: 'missing' };
      }
    }
    throw error;
  }
}
