import { pageTitleClassName } from '@/components/flight-bookings/BookingParts';
import {
  BookingGroupTabs,
  BookingsList,
} from '@/components/flight-bookings/BookingsList';
import { LoadFailed } from '@/components/flight-bookings/LoadFailed';
import {
  listMyFlightBookings,
  loadForPage,
} from '@/lib/api/flight-bookings.server';
import { pageMetadata } from '@/lib/seo';
import type { BookingGroup } from '@/lib/types/flight-bookings';

export const metadata = pageMetadata({
  title: 'My flight bookings',
  noindex: true,
});

const GROUPS: BookingGroup[] = ['upcoming', 'past', 'cancelled'];

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * /flights/bookings?group=upcoming|past|cancelled&page=1 (FLT-25).
 * Dynamic SSR: the viewer's own bookings, read with their cookies on every
 * request. Group and page live in the URL so refresh, back and shared links
 * work, and the server does the paging.
 */
export default async function MyFlightBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const group = GROUPS.find((g) => g === first(params.group)) ?? 'upcoming';
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  const loaded = await loadForPage(() => listMyFlightBookings(group, page));

  return (
    <main>
      <h1 className={pageTitleClassName}>My flight bookings</h1>
      <BookingGroupTabs group={group} />
      {loaded.ok ? (
        <BookingsList group={group} data={loaded.data} />
      ) : (
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      )}
    </main>
  );
}
