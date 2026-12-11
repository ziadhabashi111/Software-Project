import Link from 'next/link';
import { LoadFailed, NoHotel } from '@/components/hotel-moderator/PageStates';
import { RoomAvailability } from '@/components/hotel-moderator/RoomAvailability';
import { linkClassName, pageTitleClassName } from '@/components/hotel-moderator/shared';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listMyRooms, requireHotelModerator } from '@/lib/api/hotels.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Availability', noindex: true });

const hrefForPage = (page: number) =>
  page > 1
    ? `/hotel-moderator/availability?page=${page}`
    : '/hotel-moderator/availability';

/**
 * /hotel-moderator/availability?page= (HTL-04, HTL-05, HTL-06): each room's
 * bookable and blocked date ranges. Dynamic SSR with the moderator's cookies,
 * 10 rooms a page; the range forms are client components.
 */
export default async function AvailabilityPage({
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
      <h1 className={`${pageTitleClassName} mb-1`}>Availability and blocked dates</h1>
      <p className="mb-4 text-sm text-ink-muted">
        A room can be booked only on the days of its bookable ranges, minus its blocked dates.
        Both the first and the last day of a range are included.
      </p>
      {!loaded.ok ? (
        <LoadFailed reason={loaded.reason} what="your rooms" />
      ) : loaded.data.items.length === 0 ? (
        <EmptyState
          title={loaded.data.total === 0 ? 'No rooms yet' : 'No rooms on this page'}
          message="Availability is set per room."
          action={
            <Link href="/hotel-moderator/rooms" className={linkClassName}>
              Go to rooms
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {loaded.data.items.map((room) => (
              <RoomAvailability key={room.id} hotelId={viewer.hotelId} room={room} />
            ))}
          </div>
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={hrefForPage}
          />
        </>
      )}
    </main>
  );
}