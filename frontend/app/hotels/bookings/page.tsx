import { LoadFailed } from '@/components/hotel-bookings/LoadFailed';
import { pageTitleClassName } from '@/components/hotel-bookings/Parts';
import {
  ReservationGroupTabs,
  ReservationsList,
} from '@/components/hotel-bookings/ReservationsList';
import {
  listMyHotelReservations,
  loadForPage,
} from '@/lib/api/hotel-bookings.server';
import { pageMetadata } from '@/lib/seo';
import type { ReservationGroup } from '@/lib/types/hotel-bookings';

export const metadata = pageMetadata({
  title: 'My hotel bookings',
  noindex: true,
});

const GROUPS: ReservationGroup[] = ['upcoming', 'past', 'cancelled'];

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * /hotels/bookings?group=upcoming|past|cancelled&page=1 (HTL-20).
 * Dynamic SSR: the viewer's own bookings, read with their cookies on every
 * request. Group and page live in the URL so refresh, back and shared links
 * work, and the server does the paging.
 */
export default async function MyHotelBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const group = GROUPS.find((g) => g === first(params.group)) ?? 'upcoming';
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  const loaded = await loadForPage(() => listMyHotelReservations(group, page));

  return (
    <main>
      <h1 className={pageTitleClassName}>My hotel bookings</h1>
      <ReservationGroupTabs group={group} />
      {loaded.ok ? (
        <ReservationsList group={group} data={loaded.data} />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
