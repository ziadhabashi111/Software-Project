import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';

export default function PostNotFound() {
  return (
    <main className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-semibold text-ink">Post not found</h1>
      <EmptyState
        title="This post is not available"
        message="It may be a draft, it may have been removed, or the link is wrong."
        action={
          <Link href="/blog" className="text-brand-700 hover:underline">
            Browse the blog
          </Link>
        }
      />
    </main>
  );
}
