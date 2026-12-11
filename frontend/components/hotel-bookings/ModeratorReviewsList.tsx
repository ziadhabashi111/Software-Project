import Link from 'next/link';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/format';
import type { HotelReviewsPage } from '@/lib/types/hotel-bookings';
import { linkClassName } from './Parts';
import { ReviewReplyBox } from './ReviewReplyBox';
import { Stars } from './Stars';

/**
 * HTL-26: the reviews of the moderator's own hotel, newest first, paged by the
 * server, each with the hotel's reply box. Hidden reviews are not listed for
 * moderators, so there is nothing to answer on them.
 */
export function ModeratorReviewsList({
  data,
  hrefForPage,
}: {
  data: HotelReviewsPage;
  hrefForPage: (page: number) => string;
}) {
  return (
    <section aria-label="Guest reviews" className="space-y-3">
      <p className="text-sm text-ink">
        {data.averageRating === null ? (
          'No ratings yet.'
        ) : (
          <>
            <Stars rating={data.averageRating} />{' '}
            <strong>{data.averageRating.toFixed(1)}</strong> out of 5 from{' '}
            {data.ratingCount === 1 ? '1 rating' : `${data.ratingCount} ratings`}
          </>
        )}
      </p>

      {data.items.length === 0 ? (
        <EmptyState
          title={
            data.page > 1
              ? 'There are no reviews on this page.'
              : 'No guest has reviewed your hotel yet.'
          }
          message={
            data.page > 1
              ? undefined
              : 'Guests can review a stay once it is completed. Their reviews appear here for you to answer.'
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
          {data.items.map((review) => (
            <li
              key={review.id}
              className="rounded-lg border border-border bg-surface p-4 text-sm text-ink"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Stars rating={review.rating} />
                <span className="font-semibold">{review.author.name}</span>
                <span className="text-ink-muted">
                  {formatDate(review.createdAt)}
                </span>
              </div>
              {review.text ? (
                <p className="mt-2 whitespace-pre-line">{review.text}</p>
              ) : (
                <p className="mt-2 text-ink-muted">A rating without a written review.</p>
              )}
              <ReviewReplyBox
                key={`${review.id}-${review.reply?.editedAt ?? review.reply?.repliedAt ?? 'none'}`}
                reviewId={review.id}
                reply={review.reply}
              />
            </li>
          ))}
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
