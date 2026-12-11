'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { buttonClassName } from '@/components/ui/button-styles';
import { PlaneIcon } from '@/components/ui/PlaneIcon';
import { cn } from '@/lib/cn';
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
 * The one link to mark as current: the longest one that contains the page, so
 * "My flight bookings" wins over "Flights" on /flights/bookings.
 */
function currentHref(pathname: string, links: NavLink[]): string | undefined {
  return links
    .map((link) => link.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

/** The mark: a plane on a wayfinding sign. */
function Logo() {
  return (
    <Link
      href="/"
      translate="no"
      className="flex min-h-11 items-center gap-2 font-display text-xl font-bold text-ink"
    >
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-md bg-signal"
      >
        <PlaneIcon className="size-5 rotate-45 text-brand-900" />
      </span>
      Safar
    </Link>
  );
}

/**
 * The top navigation (shell). Role-based: it reads the user from `useAuth()`,
 * so it is a client island and does not make pages dynamic. A real backend
 * still enforces access: these links are only what a role is offered.
 *
 * From `lg` up the sections sit in the bar; a traveller's own pages are in the
 * account menu, while staff keep their tools in the bar. Below `lg` everything
 * is behind one Menu button, so the bar is a single row on a phone.
 */
export function SiteNav() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<'menu' | 'account' | null>(null);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);

  const roleLinks = user ? ROLE_LINKS[user.role] : [];
  const barLinks =
    user && user.role !== 'user'
      ? [...PUBLIC_LINKS, ...roleLinks]
      : PUBLIC_LINKS;
  const accountLinks = [
    ...(user?.role === 'user' ? roleLinks : []),
    { href: '/account', label: 'My account' },
  ];
  const current = currentHref(pathname, [
    ...PUBLIC_LINKS,
    ...roleLinks,
    { href: '/account', label: '' },
  ]);

  // A new page always starts with the menus closed.
  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'menu' ? menuButton : accountButton).current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      ) {
        setOpen(null);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  async function onLogout() {
    setOpen(null);
    await logout();
    router.replace('/');
  }

  const stacked = (link: NavLink) => (
    <li key={link.href}>
      <Link
        href={link.href}
        aria-current={current === link.href ? 'page' : undefined}
        onClick={() => setOpen(null)}
        className={cn(
          'flex min-h-11 items-center rounded-md border-l-4 px-3 hover:bg-brand-50',
          current === link.href
            ? 'border-signal bg-brand-50 font-semibold text-ink'
            : 'border-transparent text-ink',
        )}
      >
        {link.label}
      </Link>
    </li>
  );

  const logoutButton = (
    <button
      type="button"
      onClick={() => void onLogout()}
      className="flex min-h-11 w-full items-center rounded-md border-l-4 border-transparent px-3 text-left text-ink hover:bg-brand-50"
    >
      Log out
    </button>
  );

  return (
    <header
      ref={header}
      className="sticky top-0 z-40 border-b border-border bg-surface"
    >
      <nav
        className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4"
        aria-label="Main"
      >
        <Logo />
        <ul className="hidden h-full items-stretch gap-1 text-sm font-medium lg:flex">
          {barLinks.map((link) => (
            <li key={link.href} className="flex">
              <Link
                href={link.href}
                aria-current={current === link.href ? 'page' : undefined}
                className={cn(
                  'flex items-center border-b-4 border-t-4 border-t-transparent px-2.5',
                  current === link.href
                    ? 'border-b-signal text-ink'
                    : 'border-b-transparent text-ink-muted hover:text-ink',
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2">
          {!loading && user && (
            <>
              <NotificationBell />
              <div className="relative hidden lg:block">
                <button
                  ref={accountButton}
                  type="button"
                  aria-expanded={open === 'account'}
                  aria-controls="account-menu"
                  onClick={() => setOpen(open === 'account' ? null : 'account')}
                  className={buttonClassName('secondary', 'max-w-52')}
                >
                  <span className="truncate">{user.name}</span>
                  <Chevron up={open === 'account'} />
                </button>
                {open === 'account' && (
                  <div
                    id="account-menu"
                    className="absolute right-0 top-full mt-2 w-60 origin-top animate-tip-in rounded-lg border border-border bg-surface p-2 text-sm shadow-float"
                  >
                    <ul>{accountLinks.map(stacked)}</ul>
                    <div className="mt-2 border-t border-border pt-2">
                      {logoutButton}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          {!loading && !user && (
            <>
              <span className="hidden sm:block">
                <Link href="/login" className={buttonClassName('ghost')}>
                  Log in
                </Link>
              </span>
              <Link
                href="/register"
                className={buttonClassName('primary', 'whitespace-nowrap')}
              >
                Sign up
              </Link>
            </>
          )}
          <button
            ref={menuButton}
            type="button"
            aria-expanded={open === 'menu'}
            aria-controls="site-menu"
            onClick={() => setOpen(open === 'menu' ? null : 'menu')}
            className={buttonClassName('secondary', 'lg:hidden')}
          >
            Menu
            <Chevron up={open === 'menu'} />
          </button>
        </div>
      </nav>

      {open === 'menu' && (
        <nav
          id="site-menu"
          aria-label="Menu"
          className="absolute inset-x-0 top-full below-bar origin-top animate-tip-in overflow-y-auto overscroll-contain border-b border-border bg-surface px-4 pb-6 pt-2 shadow-float lg:hidden"
        >
          <ul>{PUBLIC_LINKS.map(stacked)}</ul>
          <div className="mt-2 border-t border-border pt-2">
            {user ? (
              <>
                <p className="truncate px-4 py-2 text-sm text-ink-muted">
                  Logged in as {user.name}
                </p>
                <ul>
                  {user.role !== 'user' && roleLinks.map(stacked)}
                  {accountLinks.map(stacked)}
                </ul>
                {logoutButton}
              </>
            ) : (
              <ul>
                {stacked({ href: '/login', label: 'Log in' })}
                {stacked({ href: '/register', label: 'Sign up' })}
              </ul>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

function Chevron({ up }: { up: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn(
        'size-4 shrink-0 fill-none stroke-current stroke-2 transition-transform',
        up && 'rotate-180',
      )}
    >
      <path d="m3 6 5 5 5-5" />
    </svg>
  );
}
