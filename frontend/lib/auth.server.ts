import { redirect } from 'next/navigation';
import { ApiRequestError } from './api';
import { serverApi } from './api.server';
import { homeForRole, loginHref } from './routes';
import type { CurrentUser, Role } from './types/common';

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

/**
 * Guard a server-rendered page. With no roles, any logged-in user passes.
 * A guest goes to login (and back here after, ACC-10); a wrong role is sent to
 * its own home. The backend still enforces every rule — this is convenience.
 */
export async function requireRole(
  roles: Role[] | undefined,
  returnTo: string,
): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref(returnTo));
  if (roles && !roles.includes(user.role)) redirect(homeForRole(user.role));
  return user;
}
