import { ModeratorReservationsTable } from '@/components/hotels/ModeratorReservationsTable';
import { pageNumber, type PageSearch } from '@/components/hotels/search-params';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listHotelReservations } from '@/lib/api/hotels.server';
import { requireRole } from '@/lib/auth.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Reservations', noindex: true });

const hrefForPage = (page: number) =>
  page > 1
    ? `/hotel-moderator/reservations?page=${page}`
    : '/hotel-moderator/reservations';

/**
 * /hotel-moderator/reservations?page= (HTL-22).
 * Dynamic SSR: the moderator's own hotel, read with their cookies on every
 * request. The backend refuses any other hotel's reservations.
 */
export default async function ModeratorReservationsPage({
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
    ? await loadForPage(() => listHotelReservations(hotelId, page))
    : null;

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Reservations</h1>
      {loaded === null ? (
        <EmptyState
          title="No hotel is linked to your account"
          message="Ask an administrator to link your account to your hotel."
        />
      ) : loaded.ok ? (
        <ModeratorReservationsTable
          data={loaded.data}
          hrefForPage={hrefForPage}
        />
      ) : loaded.reason === 'session' ? (
        <SessionRefresh />
      ) : (
        <ErrorState
          title={
            loaded.reason === 'forbidden'
              ? 'You do not have access'
              : 'We could not load the reservations'
          }
          message="You can only see the reservations of your own hotel."
        />
      )}
    </main>
  );
}
