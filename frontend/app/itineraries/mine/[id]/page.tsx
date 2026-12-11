import { ItineraryEditor } from '@/components/itineraries/ItineraryEditor';
import { LoadFailed } from '@/components/itineraries/LoadFailed';
import { getItinerary } from '@/lib/api/itineraries.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Edit itinerary', noindex: true });

/**
 * /itineraries/mine/[id] (ITN-03, 05, 07, 08, 09, 10, 12, 20).
 * Dynamic SSR: the owner's own itinerary, read with their cookies. The server
 * loads it once; the editor below is a client component that owns every edit.
 */
export default async function EditItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadForPage(() => getItinerary(id));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      {loaded.ok ? (
        <ItineraryEditor initial={loaded.data} />
      ) : (
        <LoadFailed reason={loaded.reason} />
      )}
    </main>
  );
}
