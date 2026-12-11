import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';

export default function AuthorNotFound() {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Author not found</h1>
      <EmptyState
        title="This author has no public page"
        message="The account may have been closed, or the link is wrong."
        action={
          <Link href="/blog" className="text-brand-700 hover:underline">
            Browse the blog
          </Link>
        }
      />
    </main>
  );
}
