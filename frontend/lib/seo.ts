import type { Metadata } from 'next';

const SITE = 'Travel Planning and Booking Platform';

/**
 * Builds page metadata the same way everywhere (shell). Use it in
 * `generateMetadata` on public ISR pages (posts, author pages, public
 * itineraries) for consistent titles and SEO. Private pages pass
 * `noindex: true` so search engines skip them.
 */
export function pageMetadata(opts: {
  title?: string;
  description?: string;
  /** Canonical path, e.g. `/blog/my-post`. */
  path?: string;
  noindex?: boolean;
}): Metadata {
  const title = opts.title ? `${opts.title} — ${SITE}` : SITE;
  return {
    title,
    ...(opts.description ? { description: opts.description } : {}),
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
    ...(opts.path ? { alternates: { canonical: opts.path } } : {}),
    openGraph: {
      title,
      ...(opts.description ? { description: opts.description } : {}),
      type: 'website',
    },
  };
}
