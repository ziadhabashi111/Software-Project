import { LoadFailed, NoHotel } from '@/components/hotel-moderator/PageStates';
import { RoomsManager } from '@/components/hotel-moderator/RoomsManager';
import { pageTitleClassName } from '@/components/hotel-moderator/shared';
import { Pagination } from '@/components/ui/DataTable';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listMyRooms, requireHotelModerator } from '@/lib/api/hotels.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Rooms', noindex: true });

const hrefForPage = (page: number) =>
  page > 1 ? `/hotel-moderator/rooms?page=${page}` : '/hotel-moderator/rooms';

/**
 * /hotel-moderator/rooms?page= (HTL-03, HTL-05, HTL-06). Dynamic SSR with the
 * moderator's cookies; the server pages the rooms (10 a page) and the page
 * number lives in the URL. Add, edit, deactivate and delete are client actions.
 */
export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const parsed = Number((await searchParams).page);
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const viewer = await requireHotelModerator(hrefForPage(page));
  if (viewer.status === 'expired') return <main><SessionRefresh /></main>;
  if (viewer.status === 'no-hotel') return <main><NoHotel /></main>;

  const loaded = await loadForPage(() => listMyRooms(viewer.hotelId, page));

  return (
    <main>
      <h1 className={`${pageTitleClassName} mb-4`}>Rooms</h1>
      {loaded.ok ? (
        <>
          <RoomsManager
            hotelId={viewer.hotelId}
            rooms={loaded.data.items}
            total={loaded.data.total}
          />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={hrefForPage}
          />
        </>
      ) : (
        <LoadFailed reason={loaded.reason} what="your rooms" />
      )}
    </main>
  );
}