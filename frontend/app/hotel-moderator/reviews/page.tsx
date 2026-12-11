import { ModeratorReviewsList } from '@/components/hotel-bookings/ModeratorReviewsList';
import { LoadFailed, NoHotel } from '@/components/hotel-moderator/PageStates';
import { pageNumber, type PageSearch } from '@/components/hotels/search-params';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { getHotelReviews } from '@/lib/api/hotel-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Guest reviews', noindex: true });

const hrefForPage = (page: number) =>
  page > 1 ? `/hotel-moderator/reviews?page=${page}` : '/hotel-moderator/reviews';

/**
 * /hotel-moderator/reviews?page= (HTL-26).
 * Dynamic SSR: the moderator's own hotel, read with their cookies on every
 * request so a new reply shows at once. The reply box is the only client
 * component; the backend refuses a reply to any other hotel's review.
 */
export default async function ModeratorReviewsPage({
  searchParams,
}: {
  searchParams: Promise<PageSearch>;
}) {
  const page = pageNumber((await searchParams).page);
  const viewer = await requireRole(['hotel_moderator'], hrefForPage(page));
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }

  const hotelId = viewer.user.providerId;
  const loaded = hotelId
    ? await loadForPage(() => getHotelReviews(hotelId, page))
    : null;

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Guest reviews</h1>
      {loaded === null ? (
        <NoHotel />
      ) : loaded.ok ? (
        <ModeratorReviewsList data={loaded.data} hrefForPage={hrefForPage} />
      ) : (
        <LoadFailed reason={loaded.reason} what="your hotel's reviews" />
      )}
    </main>
  );
}
