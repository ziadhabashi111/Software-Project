import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/format';
import type { HotelReviewsPage } from '@/lib/types/hotel-bookings';
import { linkClassName, sectionTitleClassName } from './Parts';
import { ReportSlot } from './ReportSlot';
import { Stars } from './Stars';

/**
 * HTL-24: the hotel's average rating and its reviews, newest first, paged by
 * the server. Hidden reviews reach only their author and admins; they are
 * marked so the author knows why others cannot see theirs.
 */
export function HotelReviewsList({
  hotelName,
  data,
  viewerId,
  hrefForPage,
}: {
  hotelName: string;
  data: HotelReviewsPage;
  viewerId: string | null;
  hrefForPage: (page: number) => string;
}) {
  return (
    <section aria-labelledby="reviews-title" className="space-y-3">
      <h2 id="reviews-title" className={sectionTitleClassName}>
        Reviews of {hotelName}
      </h2>
      <p className="text-sm text-ink">
        {data.averageRating === null ? (
          'No ratings yet.'
        ) : (
          <>
            <Stars rating={data.averageRating} />{' '}
            <strong>{data.averageRating.toFixed(1)}</strong> out of 5 from{' '}
            {data.ratingCount === 1
              ? '1 rating'
              : `${data.ratingCount} ratings`}
          </>
        )}
      </p>

      {data.items.length === 0 ? (
        <EmptyState
          title={
            data.page > 1
              ? 'There are no reviews on this page.'
              : 'No one has reviewed this hotel yet.'
          }
          action={
            data.page > 1 ? (
              <Link href={hrefForPage(1)} className={linkClassName}>
                Back to the first page
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="m-0 list-none space-y-3 p-0">
          {data.items.map((review) => {
            const mine = viewerId !== null && review.author.id === viewerId;
            return (
              <li
                key={review.id}
                className="rounded-lg border border-border bg-surface p-4 text-sm text-ink"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Stars rating={review.rating} />
                  <span className="font-semibold">
                    {mine ? 'You' : review.author.name}
                  </span>
                  <span className="text-ink-muted">
                    {formatDate(review.createdAt)}
                  </span>
                  {review.isHidden && (
                    <Badge tone="warning">Hidden by moderators</Badge>
                  )}
                </div>
                {review.text && (
                  <p className="mt-2 whitespace-pre-line">{review.text}</p>
                )}
                {review.reply && (
                  <div className="mt-3 rounded-md border border-border bg-surface-muted p-3">
                    <p className="font-medium">Reply from the hotel</p>
                    <p className="mt-1 whitespace-pre-line">
                      {review.reply.text}
                    </p>
                  </div>
                )}
                {!mine && (
                  <div className="mt-2">
                    <ReportSlot type="review" id={review.id} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={hrefForPage}
      />
    </section>
  );
}
