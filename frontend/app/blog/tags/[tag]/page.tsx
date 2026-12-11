import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitleClassName } from '@/components/blog/errors';
import { PostCards } from '@/components/blog/PostList';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { pageParam, postsWithTag } from '@/lib/api/blog.public';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const tag = decodeURIComponent((await params).tag).toLowerCase();
  return pageMetadata({
    title: `Posts tagged #${tag}`,
    description: `Travel blog posts tagged ${tag}.`,
    path: `/blog/tags/${encodeURIComponent(tag)}`,
  });
}

/**
 * /blog/tags/[tag]?page= (BLG-08).
 * Dynamic SSR: a paginated list whose page lives in the URL and that changes
 * whenever a post with the tag is published; no cookies are read.
 */
export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<{ tag: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tag = decodeURIComponent((await params).tag).trim().toLowerCase();
  const page = pageParam((await searchParams).page);
  const data = await postsWithTag(tag, page);
  const base = `/blog/tags/${encodeURIComponent(tag)}`;

  return (
    <main>
      <p className="mb-2 text-sm">
        <Link href="/blog" className="text-brand-700 hover:underline">
          ← All posts
        </Link>
      </p>
      <h1 className={pageTitleClassName}>Posts tagged #{tag}</h1>
      <div className="mt-4">
        {data.items.length === 0 ? (
          <EmptyState
            title="No posts with this tag"
            message="No published post uses this tag yet."
          />
        ) : (
          <PostCards posts={data.items} />
        )}
      </div>
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={(n) => `${base}?page=${n}`}
      />
    </main>
  );
}
