import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageTitleClassName, sectionTitleClassName } from '@/components/blog/errors';
import { MoreFromAuthor } from '@/components/blog/MoreFromAuthor';
import { ItinerarySummaryCard } from '@/components/blog/PostContent';
import { PostCards } from '@/components/blog/PostList';
import { EmptyState } from '@/components/ui/EmptyState';
import { getAuthor } from '@/lib/api/blog.public';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

/**
 * /blog/authors/[id] (BLG-12).
 * ISR: an author's public page is the same for everyone and changes rarely, so
 * it is cached and rebuilt at most every 60 seconds. Further pages load in a
 * client island, so the page reads neither cookies nor search params.
 * Deactivated authors answer 404 (ACC-12).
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
  const author = await getAuthor(id);
  if (!author) return pageMetadata({ title: 'Author not found', noindex: true });
  return pageMetadata({
    title: `${author.name} — travel posts`,
    description: `Posts and public itineraries by ${author.name}.`,
    path: `/blog/authors/${author.id}`,
  });
}

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const author = await getAuthor(id);
  if (!author) notFound();

  return (
    <main>
      <h1 className={pageTitleClassName}>{author.name}</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Member since <time dateTime={author.joinedAt}>{formatDate(author.joinedAt)}</time>
      </p>

      <section aria-labelledby="author-posts" className="mt-6">
        <h2 id="author-posts" className={sectionTitleClassName}>
          Posts ({author.posts.total})
        </h2>
        <div className="mt-3">
          {author.posts.items.length === 0 ? (
            <EmptyState title="No published posts yet" />
          ) : (
            <PostCards posts={author.posts.items} showAuthor={false} />
          )}
          <MoreFromAuthor
            authorId={author.id}
            kind="posts"
            total={author.posts.total}
            limit={author.posts.limit}
          />
        </div>
      </section>

      <section aria-labelledby="author-itineraries" className="mt-8">
        <h2 id="author-itineraries" className={sectionTitleClassName}>
          Public itineraries ({author.itineraries.total})
        </h2>
        <div className="mt-3 flex flex-col gap-3">
          {author.itineraries.items.length === 0 ? (
            <EmptyState title="No public itineraries yet" />
          ) : (
            author.itineraries.items.map((it) => (
              <ItinerarySummaryCard key={it.id} itinerary={it} />
            ))
          )}
        </div>
        <MoreFromAuthor
          authorId={author.id}
          kind="itineraries"
          total={author.itineraries.total}
          limit={author.itineraries.limit}
        />
      </section>
    </main>
  );
}
