import Link from 'next/link';
import { BlogSearchForm } from '@/components/blog/BlogSearchForm';
import { pageTitleClassName } from '@/components/blog/errors';
import { PostCards } from '@/components/blog/PostList';
import { WriteLink } from '@/components/blog/WriteLink';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { browsePosts, pageParam, textParam } from '@/lib/api/blog.public';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Travel blog',
  description: 'Stories and tips from travellers, searchable by title, tag or author.',
  path: '/blog',
});

/**
 * /blog?q=&tag=&page= (BLG-02, BLG-09).
 * Dynamic SSR: the list changes with every new post, like and comment, and the
 * keyword, tag and page live in the URL, so the server fetches on each request.
 * No cookies are read: every visitor sees the same published posts.
 */
export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = textParam(params.q);
  const tag = q ? undefined : textParam(params.tag)?.toLowerCase();
  const page = pageParam(params.page);
  const data = await browsePosts({ q, tag, page });

  const hrefForPage = (n: number) => {
    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (tag) query.set('tag', tag);
    query.set('page', String(n));
    return `/blog?${query}`;
  };

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitleClassName}>Travel blog</h1>
        <WriteLink />
      </div>
      <BlogSearchForm initialQuery={q ?? ''} />
      <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
        {q
          ? `${data.total} ${data.total === 1 ? 'result' : 'results'} for “${q}”, most liked and discussed first`
          : tag
            ? `Posts tagged #${tag}`
            : 'Newest posts first'}
      </p>
      <div className="mt-3">
        {data.items.length === 0 ? (
          <EmptyState
            title={q ? 'No results' : 'No posts yet'}
            message={
              q
                ? 'No published post matches that keyword. Try another word.'
                : 'When travellers publish posts, they appear here.'
            }
            action={
              q ? (
                <Link href="/blog" className="text-brand-700 hover:underline">
                  See all posts
                </Link>
              ) : undefined
            }
          />
        ) : (
          <PostCards posts={data.items} />
        )}
      </div>
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={hrefForPage}
      />
    </main>
  );
}
