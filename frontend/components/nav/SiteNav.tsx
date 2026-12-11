'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';
import type { Role } from '@/lib/types/common';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface NavLink {
  href: string;
  label: string;
}

/** Links everyone sees, including guests. */
const PUBLIC_LINKS: NavLink[] = [
  { href: '/flights', label: 'Flights' },
  { href: '/hotels', label: 'Hotels' },
  { href: '/itineraries/public', label: 'Itineraries' },
  { href: '/blog', label: 'Blog' },
];

/** Extra links per role, added when logged in. */
const ROLE_LINKS: Record<Role, NavLink[]> = {
  user: [
    { href: '/flights/bookings', label: 'My flight bookings' },
    { href: '/hotels/bookings', label: 'My hotel bookings' },
    { href: '/itineraries/mine', label: 'My itineraries' },
    { href: '/favourites', label: 'Favourites' },
    { href: '/notifications', label: 'Notifications' },
  ],
  admin: [
    { href: '/admin/accounts', label: 'Accounts' },
    { href: '/admin/bookings', label: 'Bookings' },
    { href: '/admin/reports', label: 'Reports' },
    { href: '/admin/audit-logs', label: 'Audit logs' },
    { href: '/admin/analytics', label: 'Analytics' },
  ],
  airline_moderator: [{ href: '/airline', label: 'My airline' }],
  hotel_moderator: [{ href: '/hotel-moderator', label: 'My hotel' }],
};

/**
 * The top navigation (shell). Role-based: it reads the user from `useAuth()`,
 * so it is a client island and does not make pages dynamic. A real backend
 * still enforces access — these links are only what a role is offered.
 */
export function SiteNav() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const links = [...PUBLIC_LINKS, ...(user ? ROLE_LINKS[user.role] : [])];

  async function onLogout() {
    await logout();
    router.replace('/');
  }

  return (
    <header className="border-b border-border bg-surface">
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
        aria-label="Main"
      >
        <Link href="/" className="font-semibold text-ink">
          Safar
        </Link>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-ink-muted hover:text-brand-700"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {loading ? null : user ? (
            <>
              <Link
                href="/account"
                className="text-ink-muted hover:text-brand-700"
              >
                {user.name}
              </Link>
              <NotificationBell />
              <Button variant="ghost" onClick={onLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-ink-muted hover:text-brand-700">
                Log in
              </Link>
              <Link href="/register">
                <Button>Sign up</Button>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
