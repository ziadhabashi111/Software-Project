import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageTitleClassName, sectionTitleClassName } from '@/components/blog/errors';
import { FavouriteButton } from '@/components/favourites/FavouriteButton';
import { CloneButton } from '@/components/itineraries/CloneButton';
import { DownloadItineraryPdfButton } from '@/components/itineraries/DownloadItineraryPdfButton';
import {
  ItineraryBudget,
  ItineraryDays,
} from '@/components/itineraries/PublicItineraryDetail';
import { ReportButton } from '@/components/report/ReportButton';
import { getPublicItinerary } from '@/lib/api/public-itineraries';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

/**
 * /itineraries/public/[id] (ITN-21).
 * ISR: a public itinerary reads the same for everyone, so it is cached and
 * rebuilt at most every 60 seconds. It never reads cookies; "Copy" and
 * "Report" are client islands. Private, hidden and deleted itineraries answer
 * 404 to an anonymous read and show the not-found page.
 */
export const revalidate = 60;

export function generateStaticParams(): { id: string }[] {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const it = await getPublicItinerary(id);
  if (!it) return pageMetadata({ title: 'Itinerary not found', noindex: true });
  return pageMetadata({
    title: it.title,
    description: `A ${it.days.length}-day itinerary through ${it.countries.join(', ')} by ${it.author.name}.`,
    path: `/itineraries/public/${it.id}`,
  });
}

export default async function PublicItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const it = await getPublicItinerary(id);
  if (!it) notFound();

  return (
    <main>
      <p className="mb-2 text-sm">
        <Link href="/itineraries/public" className="text-brand-700 hover:underline">
          ← Public itineraries
        </Link>
      </p>
      <h1 className={pageTitleClassName}>{it.title}</h1>
      <p className="mt-1 text-sm text-ink-muted">
        By{' '}
        <Link href={`/blog/authors/${it.author.id}`} className="text-brand-700 hover:underline">
          {it.author.name}
        </Link>{' '}
        · {it.days.length} {it.days.length === 1 ? 'day' : 'days'} · from{' '}
        {formatDate(it.startDate)} · {it.countries.join(', ')}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <CloneButton itineraryId={it.id} />
        <DownloadItineraryPdfButton itineraryId={it.id} />
        <FavouriteButton type="itinerary" id={it.id} />
        <ReportButton type="itinerary" id={it.id} />
      </div>

      <section aria-labelledby="days-title" className="mt-8">
        <h2 id="days-title" className={`${sectionTitleClassName} mb-3`}>
          Days
        </h2>
        <ItineraryDays itinerary={it} />
      </section>

      <section aria-labelledby="budget-title" className="mt-8">
        <h2 id="budget-title" className={`${sectionTitleClassName} mb-3`}>
          Budget
        </h2>
        <ItineraryBudget budget={it.budget} />
      </section>
    </main>
  );
}
