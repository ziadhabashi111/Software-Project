import { LoadFailed, NoHotel } from '@/components/hotel-moderator/PageStates';
import { PeriodPicker } from '@/components/hotel-moderator/PeriodPicker';
import { StatusCalendar } from '@/components/hotel-moderator/StatusCalendar';
import {
  addDays,
  checkRange,
  daysBetween,
  pageTitleClassName,
  todayIso,
} from '@/components/hotel-moderator/shared';
import { Pagination } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { getRoomStatus, requireHotelModerator } from '@/lib/api/hotels.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';
import { HOTEL_LIMITS } from '@/lib/types/hotels';

export const metadata = pageMetadata({ title: 'Room status', noindex: true });

/** The period shown when the URL does not name one: today and the next 13 nights. */
const DEFAULT_NIGHTS = 14;

/**
 * /hotel-moderator/calendar?from=&to=&page= (HTL-08): each room's status night
 * by night. Dynamic SSR with the moderator's cookies; the period and the page
 * live in the URL so refresh and shared links keep them.
 */
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; page?: string }>;
}) {
  const params = await searchParams;
  const from = params.from ?? todayIso();
  const to = params.to ?? addDays(from, DEFAULT_NIGHTS - 1);
  const parsed = Number(params.page);
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const hrefForPage = (p: number) => {
    const q = new URLSearchParams({ from, to });
    if (p > 1) q.set('page', String(p));
    return `/hotel-moderator/calendar?${q}`;
  };

  const viewer = await requireHotelModerator(hrefForPage(page));
  if (viewer.status === 'expired') return <main><SessionRefresh /></main>;
  if (viewer.status === 'no-hotel') return <main><NoHotel /></main>;

  const problem =
    checkRange(from, to) ??
    (daysBetween(from, to) + 1 > HOTEL_LIMITS.calendarNights
      ? `Choose at most ${HOTEL_LIMITS.calendarNights} days.`
      : null);
  const loaded = problem
    ? null
    : await loadForPage(() => getRoomStatus(viewer.hotelId, from, to, page));

  return (
    <main>
      <h1 className={`${pageTitleClassName} mb-4`}>Room status</h1>
      <PeriodPicker key={`${from}_${to}`} from={from} to={to} />
      {problem ? (
        <ErrorState title="Choose another period" message={problem} />
      ) : !loaded ? null : loaded.ok ? (
        <>
          <StatusCalendar view={loaded.data} />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={hrefForPage}
          />
        </>
      ) : (
        <LoadFailed reason={loaded.reason} what="the room status for this period" />
      )}
    </main>
  );
}