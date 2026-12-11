import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuthorActions } from '@/components/blog/AuthorActions';
import { Comments } from '@/components/blog/Comments';
import { pageTitleClassName } from '@/components/blog/errors';
import { LikeButton } from '@/components/blog/LikeButton';
import {
  ImageGallery,
  ItinerarySummaryCard,
  PostBody,
} from '@/components/blog/PostContent';
import { TagList } from '@/components/blog/PostList';
import { getPublishedPost } from '@/lib/api/blog.public';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

/**
 * /blog/[id] (BLG-02, BLG-08, BLG-10, BLG-13).
 * ISR: a published post is the same for every reader, so it is built once and
 * rebuilt at most every 60 seconds, or at once after the author or an admin
 * changes it (revalidatePublic). It never reads cookies: likes, comments,
 * "Edit" and "Report" are client islands. Drafts, hidden and deleted posts
 * answer 404 to an anonymous read, so they show the not-found page.
 */
export const revalidate = 60;

export function generateStaticParams(): { id: string }[] {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPublishedPost(id);
  if (!post) return pageMetadata({ title: 'Post not found', noindex: true });
  return pageMetadata({
    title: post.title,
    description: post.body.replace(/\s+/g, ' ').trim().slice(0, 160),
    path: `/blog/${post.id}`,
  });
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await getPublishedPost(id);
  if (!post) notFound();

  return (
    <main className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm">
        <Link href="/blog" className="text-brand-700 hover:underline">
          ← All posts
        </Link>
      </p>
      <article>
        <h1 className={pageTitleClassName}>{post.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          By{' '}
          <Link href={`/blog/authors/${post.author.id}`} className="text-brand-700 hover:underline">
            {post.author.name}
          </Link>{' '}
          · <time dateTime={post.date}>{formatDate(post.date)}</time>
        </p>
        <div className="mt-3">
          <TagList tags={post.tags} />
        </div>
        <div className="mt-6">
          <PostBody body={post.body} />
        </div>
        <div className="mt-6">
          <ImageGallery images={post.images} alt={post.title} />
        </div>
        {post.itinerary && (
          <div className="mt-6">
            <ItinerarySummaryCard itinerary={post.itinerary} heading="Itinerary from this trip" />
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-border pt-4">
          <LikeButton postId={post.id} initialCount={post.likeCount} />
          <AuthorActions postId={post.id} authorId={post.author.id} />
        </div>
      </article>
      <Comments postId={post.id} />
    </main>
  );
}
