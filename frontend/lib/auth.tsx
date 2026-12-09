'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';
import { loginHref } from './routes';
import type { CurrentUser, Role } from './types/common';

interface AuthState {
  user: CurrentUser | null;
  loading: boolean;
  /** Re-read `/auth/me` (after login, profile edit, etc.). Returns the user, or null. */
  refresh: () => Promise<CurrentUser | null>;
  /** Log out on the backend and clear the local user. */
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Holds the logged-in user for client components (shell). Loads `/auth/me` in
 * the browser on mount; it is deliberately NOT read in the root layout, because
 * that would turn every page (ISR included) dynamic. Anything that depends on
 * the viewer is a client island that reads `useAuth()`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (): Promise<CurrentUser | null> => {
    try {
      // redirect:false — a guest on a public page must not be bounced to login.
      const me = await api<CurrentUser>(
        '/auth/me',
        {},
        { retryOn401: true, redirect: false },
      );
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' }, { retryOn401: false });
    } catch {
      // Clear locally even if the network call fails.
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

/**
 * Guards a client subtree. A guest is sent to login and back (ACC-10); a user
 * without one of `roles` sees `fallback`. Guards are convenience only; the
 * backend enforces access, so still handle the 403 from the API.
 */
export function RequireRole({
  roles,
  children,
  fallback,
}: {
  roles?: Role[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(loginHref(pathname));
  }, [loading, user, router, pathname]);

  if (loading) return <p aria-busy="true">Loading…</p>;
  if (!user) return null;
  if (roles && !roles.includes(user.role)) {
    return (
      fallback ?? (
        <p role="alert">You do not have access to this page.</p>
      )
    );
  }
  return <>{children}</>;
}
