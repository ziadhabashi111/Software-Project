import Link from 'next/link';
import type { ReactNode } from 'react';

const LINKS = [
  { href: '/airline', label: 'Overview' },
  { href: '/airline/flights', label: 'Flights' },
  { href: '/airline/flights/new', label: 'New flight' },
  { href: '/airline/policies', label: 'Policies' },
];

/** The airline moderator's area: one small navigation shared by its pages. */
export default function AirlineLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <nav aria-label="Airline" className="mb-6 flex flex-wrap gap-x-4 gap-y-1 border-b border-border pb-3 text-sm">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="text-ink-muted hover:text-brand-700">
            {link.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
