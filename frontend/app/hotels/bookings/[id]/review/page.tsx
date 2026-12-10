import Link from 'next/link';
import { HotelReviewsList } from '@/components/hotel-bookings/HotelReviewsList';
import { LoadFailed } from '@/components/hotel-bookings/LoadFailed';
import {
  linkClassName,
  pageTitleClassName,
} from '@/components/hotel-bookings/Parts';
import { ReviewForm } from '@/components/hotel-bookings/ReviewForm';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  findMyReview,
  getHotelReviews,
  getMyHotelReservation,
  loadForPage,
} from '@/lib/api/hotel-bookings.server';
import { getCurrentUser } from '@/lib/auth.server';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Review your stay',
  noindex: true,
});

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * /hotels/bookings/[id]/review?page=1 (HTL-23, HTL-24).
 * Dynamic SSR: it reads the viewer's own reservation and their review (which
 * may be hidden from everyone else) with their cookies. Only the form runs in
 * the browser; the review list is paged by the server.
 */
export default async function ReviewStayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const parsed = Number(first((await searchParams).page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  const loaded = await loadForPage(() => getMyHotelReservation(id));
  if (!loaded.ok) {
    return (
      <main>
        <h1 className={pageTitleClassName}>Review your stay</h1>
        <div className="mt-4">
          <LoadFailed reason={loaded.reason} />
        </div>
      </main>
    );
  }
  const reservation = loaded.data;
  const backLink = (
    <Link href={`/hotels/bookings/${id}`} className={linkClassName}>
      Back to this booking
    </Link>
  );

  if (reservation.status !== 'COMPLETED') {
    return (
      <main>
        <h1 className={pageTitleClassName}>Review your stay</h1>
        <div className="mt-4">
          <EmptyState
            title="You can review this stay once it is completed"
            message={`Reviews open after check-out on ${formatDate(reservation.checkOut)}.`}
            action={backLink}
          />
        </div>
      </main>
    );
  }

  const hotelId = reservation.hotel.id;
  const [viewer, reviews, mine] = await Promise.all([
    getCurrentUser(),
    getHotelReviews(hotelId, page),
    findMyReview(hotelId, id),
  ]);
  const isTraveller = viewer?.role === 'user';

  return (
    <main className="space-y-6">
      <div>
        <h1 className={pageTitleClassName}>Review your stay</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {reservation.hotel.name}, {formatDate(reservation.checkIn)} to{' '}
          {formatDate(reservation.checkOut)}
        </p>
      </div>
      {isTraveller && (
        <ReviewForm
          key={mine?.id ?? 'new'}
          reservationId={id}
          existing={mine}
        />
      )}
      <HotelReviewsList
        hotelName={reservation.hotel.name}
        data={reviews}
        viewerId={viewer?.id ?? null}
        hrefForPage={(p) =>
          `/hotels/bookings/${id}/review${p > 1 ? `?page=${p}` : ''}`
        }
      />
      <p>{backLink}</p>
    </main>
  );
}
