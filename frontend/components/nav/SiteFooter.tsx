import Link from 'next/link';

const LINKS = [
  { href: '/flights', label: 'Flights' },
  { href: '/hotels', label: 'Hotels' },
  { href: '/itineraries/public', label: 'Itineraries' },
  { href: '/blog', label: 'Blog' },
];

/** The footer on every page (shell): the public sections once more. */
export function SiteFooter() {
  return (
    <footer className="on-dark bg-brand-900 text-brand-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8">
        <p className="text-sm">
          <span
            translate="no"
            className="font-display text-base font-bold text-white"
          >
            Safar
          </span>
          <span className="mt-1 block">
            Flights, hotels and trip plans in one place.
          </span>
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 text-sm">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center hover:text-white hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
