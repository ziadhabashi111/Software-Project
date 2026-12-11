'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const TABS = [
  { href: '/hotel-moderator', label: 'Hotel & policies' },
  { href: '/hotel-moderator/rooms', label: 'Rooms' },
  { href: '/hotel-moderator/availability', label: 'Availability' },
  { href: '/hotel-moderator/calendar', label: 'Room status' },
  { href: '/hotel-moderator/reservations', label: 'Reservations' },
  { href: '/hotel-moderator/reviews', label: 'Reviews' },
];

/** The hotel moderator's section links. Wraps on a phone instead of scrolling the page. */
export function ModeratorTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Hotel moderator" className="mb-6 border-b border-border">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-block border-b-2 py-2 text-sm font-medium',
                  active
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-ink-muted hover:text-ink',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}