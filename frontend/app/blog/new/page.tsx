import Link from 'next/link';
import { pageTitleClassName } from '@/components/blog/errors';
import { PostEditor } from '@/components/blog/PostEditor';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Write a post', noindex: true });

/**
 * /blog/new (BLG-01).
 * Dynamic SSR shell that checks the viewer is a traveller, then a client
 * editor; the post starts as a draft unless published straight away.
 */
export default async function NewPostPage() {
  await requireRole(['user'], '/blog/new');
  return (
    <main className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm">
        <Link href="/blog/mine" className="text-brand-700 hover:underline">
          ← My posts
        </Link>
      </p>
      <h1 className={`${pageTitleClassName} mb-4`}>Write a post</h1>
      <PostEditor />
    </main>
  );
}
