import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { PublicPostRow } from '@/lib/types/blog';

/** Tag chips linking to the tag page (BLG-08). */
export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={`/blog/tags/${encodeURIComponent(tag)}`}
            className="inline-flex min-h-8 items-center rounded-md bg-brand-50 px-2.5 text-sm text-brand-700 hover:bg-brand-100"
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Likes and comments, as text so colour is never the only signal. */
export function PostCounts({
  likeCount,
  commentCount,
}: {
  likeCount: number;
  commentCount: number;
}) {
  return (
    <span className="text-sm text-ink-muted">
      {likeCount} {likeCount === 1 ? 'like' : 'likes'}, {commentCount}{' '}
      {commentCount === 1 ? 'comment' : 'comments'}
    </span>
  );
}

/** One published post in a list: title, author, date, excerpt (BLG-02, BLG-09). */
export function PostCard({
  post,
  showAuthor = true,
}: {
  post: PublicPostRow;
  showAuthor?: boolean;
}) {
  return (
    <article className="rounded-lg border border-border bg-surface p-5 transition-colors hover:border-brand-400 sm:p-6">
      <h2 className="text-xl font-bold text-ink">
        <Link href={`/blog/${post.id}`} className="hover:text-brand-700 hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm text-ink-muted">
        {showAuthor && (
          <>
            By{' '}
            <Link href={`/blog/authors/${post.author.id}`} className="text-brand-700 hover:underline">
              {post.author.name}
            </Link>{' '}
            ·{' '}
          </>
        )}
        <time dateTime={post.date}>{formatDate(post.date)}</time>
      </p>
      {post.excerpt && <p className="mt-3 max-w-prose leading-relaxed text-ink">{post.excerpt}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <TagList tags={post.tags} />
        <PostCounts likeCount={post.likeCount} commentCount={post.commentCount} />
      </div>
    </article>
  );
}

export function PostCards({
  posts,
  showAuthor = true,
}: {
  posts: PublicPostRow[];
  showAuthor?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} showAuthor={showAuthor} />
      ))}
    </div>
  );
}
