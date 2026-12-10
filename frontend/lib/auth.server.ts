import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiRequestError } from './api';
import { serverApi } from './api.server';
import { homeForRole, loginHref } from './routes';
import type { CurrentUser, Role } from './types/common';

/** The refresh cookie the backend sets (httpOnly). Present means "has a session". */
const REFRESH_COOKIE = 'refresh_token';

/**
 * The current user in a server component, or null if not logged in (shell).
 * Reads cookies, so it makes the page dynamic — never call it from an ISR page.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    return await serverApi<CurrentUser>('/auth/me');
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null;
    }
    throw error;
  }
}

/** What `requireRole` found. `expired` means: refresh the session in the browser. */
export type Viewer =
  { status: 'ok'; user: CurrentUser } | { status: 'expired' };

/**
 * Guard a server-rendered page. With no roles, any logged-in user passes.
 * A guest goes to login (and back here after, ACC-10); a wrong role is sent to
 * its own home. The backend still enforces every rule — this is convenience.
 *
 * A 401 with a refresh cookie still present means the access token merely
 * expired (the browser drops it after about 15 minutes), so the user is NOT
 * sent to login: it returns `{ status: 'expired' }` and the page renders
 * `<SessionRefresh />`, which refreshes in the browser and re-renders (3.3).
 * Never refresh on the server: a second refresh would revoke the session.
 *
 *   const viewer = await requireRole(['admin'], '/admin/accounts');
 *   if (viewer.status === 'expired') return <SessionRefresh />;
 */
export async function requireRole(
  roles: Role[] | undefined,
  returnTo: string,
): Promise<Viewer> {
  let user: CurrentUser;
  try {
    user = await serverApi<CurrentUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      const store = await cookies();
      if (store.has(REFRESH_COOKIE)) return { status: 'expired' };
      redirect(loginHref(returnTo));
    }
    if (error instanceof ApiRequestError && error.status === 403) {
      redirect(loginHref(returnTo));
    }
    throw error;
  }
  if (roles && !roles.includes(user.role)) redirect(homeForRole(user.role));
  return { status: 'ok', user };
}
