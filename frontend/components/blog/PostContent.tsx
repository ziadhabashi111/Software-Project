import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { PostImage, PublicItinerarySummary } from '@/lib/types/blog';

/**
 * Uploaded images are served by the backend from its own host (GEN-08), so a
 * plain <img> is used: next/image would need that host in the shell's config.
 */
export function ImageGallery({ images, alt }: { images: PostImage[]; alt: string }) {
  if (images.length === 0) return null;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Images">
      {images.map((image, i) => (
        <li key={image.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted upload, see above */}
          <img
            src={image.url}
            alt={`${alt}, image ${i + 1} of ${images.length}`}
            loading="lazy"
            className="h-56 w-full rounded-lg border border-border object-cover"
          />
        </li>
      ))}
    </ul>
  );
}

/** The post body as plain text: line breaks kept, never rendered as HTML. */
export function PostBody({ body }: { body: string }) {
  return (
    <div className="whitespace-pre-line break-words text-base leading-7 text-ink">
      {body}
    </div>
  );
}

/** BLG-13 / ITN-21: a public itinerary as a summary card. */
export function ItinerarySummaryCard({
  itinerary,
  heading,
}: {
  itinerary: PublicItinerarySummary;
  heading?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      {heading && (
        <p className="mb-1 text-xs font-medium uppercase text-ink-muted">{heading}</p>
      )}
      <Link
        href={`/itineraries/public/${itinerary.id}`}
        className="font-semibold text-brand-700 hover:underline"
      >
        {itinerary.title}
      </Link>
      <p className="mt-1 text-sm text-ink-muted">
        {itinerary.dayCount} {itinerary.dayCount === 1 ? 'day' : 'days'} · from{' '}
        {formatDate(itinerary.startDate)} · {itinerary.countries.join(', ')}
      </p>
    </div>
  );
}
