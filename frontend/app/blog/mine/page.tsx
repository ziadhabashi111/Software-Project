import Link from 'next/link';
import { pageTitleClassName } from '@/components/blog/errors';
import { LoadFailed } from '@/components/blog/LoadFailed';
import { MyPostsTable } from '@/components/blog/MyPostsTable';
import { buttonClassName } from '@/components/ui/button-styles';
import { Pagination } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
import { pageParam, textParam } from '@/lib/api/blog.public';
import { listMyPosts, load } from '@/lib/api/blog.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';
import type { PostStatus } from '@/lib/types/blog';

export const metadata = pageMetadata({ title: 'My posts', noindex: true });

const FILTERS: { value?: PostStatus; label: string }[] = [
  { label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
];

/**
 * /blog/mine?status=&page= (BLG-03).
 * Dynamic SSR: the viewer's own posts, drafts included, read with their
 * cookies on every request. Filter and page live in the URL.
 */
export default async function MyPostsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const statusText = textParam(params.status);
  const status = FILTERS.find((f) => f.value && f.value === statusText)?.value;
  const page = pageParam(params.page);
  await requireRole(['user'], '/blog/mine');
  const loaded = await load(() => listMyPosts(page, status));

  const href = (s: PostStatus | undefined, n = 1) => {
    const query = new URLSearchParams();
    if (s) query.set('status', s);
    if (n > 1) query.set('page', String(n));
    const text = query.toString();
    return text ? `/blog/mine?${text}` : '/blog/mine';
  };

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitleClassName}>My posts</h1>
        <Link href="/blog/new" className={buttonClassName()}>Write a post</Link>
      </div>
      <nav aria-label="Filter posts" className="mb-4 flex gap-2 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={href(f.value)}
            aria-current={f.value === status ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1',
              f.value === status
                ? 'bg-brand-600 text-white'
                : 'border border-border bg-surface text-ink hover:bg-surface-muted',
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {loaded.ok ? (
        <>
          <MyPostsTable rows={loaded.data.items} filtered={!!status} />
          <Pagination
            page={loaded.data.page}
            total={loaded.data.total}
            limit={loaded.data.limit}
            hrefForPage={(n) => href(status, n)}
          />
        </>
      ) : (
        <LoadFailed reason={loaded.reason} />
      )}
    </main>
  );
}
