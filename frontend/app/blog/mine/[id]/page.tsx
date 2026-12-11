import Link from 'next/link';
import { pageTitleClassName } from '@/components/blog/errors';
import { ItineraryPicker } from '@/components/blog/ItineraryPicker';
import { LoadFailed } from '@/components/blog/LoadFailed';
import { PostEditor } from '@/components/blog/PostEditor';
import { PostImagesManager } from '@/components/blog/PostImagesManager';
import { getMyPost, load } from '@/lib/api/blog.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Edit post', noindex: true });

/**
 * /blog/mine/[id] (BLG-04, BLG-10, BLG-13).
 * Dynamic SSR: loads one of the viewer's own posts (drafts included) with
 * their cookies; the editor, images and itinerary link are client components.
 */
export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole(['user'], `/blog/mine/${id}`);
  const loaded = await load(() => getMyPost(id));

  return (
    <main className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm">
        <Link href="/blog/mine" className="text-brand-700 hover:underline">
          ← My posts
        </Link>
      </p>
      <h1 className={`${pageTitleClassName} mb-4`}>Edit post</h1>
      {loaded.ok ? (
        <>
          <PostEditor key={loaded.data.updatedAt} post={loaded.data} />
          <PostImagesManager key={`img-${loaded.data.updatedAt}`} post={loaded.data} />
          <ItineraryPicker key={`it-${loaded.data.updatedAt}`} post={loaded.data} />
        </>
      ) : (
        <LoadFailed reason={loaded.reason} />
      )}
    </main>
  );
}
