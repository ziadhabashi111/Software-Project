'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const TABS = [
  { href: '/airline', label: 'Overview' },
  { href: '/airline/flights', label: 'Flights' },
  { href: '/airline/flights/new', label: 'New flight' },
  { href: '/airline/policies', label: 'Policies' },
];

/** The airline moderator's section links, with the current one marked. */
export function AirlineTabs() {
  const pathname = usePathname();
  const current = TABS.map((tab) => tab.href)
    .filter(
      (href) =>
        pathname === href ||
        (href !== '/airline' && pathname.startsWith(`${href}/`)),
    )
    .sort((a, b) => b.length - a.length)[0];
  return (
    <nav aria-label="Airline" className="mb-6 border-b border-border">
      <ul className="flex flex-wrap gap-x-4">
        {TABS.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={current === tab.href ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center border-b-4 text-sm font-medium',
                current === tab.href
                  ? 'border-signal text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
