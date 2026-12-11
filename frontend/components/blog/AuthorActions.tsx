'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';
import { ReportButton } from '@/components/report/ReportButton';

/**
 * On a published post: the author gets "Edit", anyone else gets "Report"
 * (GEN-09). A client island, so the post page stays static.
 */
export function AuthorActions({
  postId,
  authorId,
}: {
  postId: string;
  authorId: string;
}) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user && user.id === authorId) {
    return (
      <Link href={`/blog/mine/${postId}`}>
        <Button variant="secondary">Edit post</Button>
      </Link>
    );
  }
  return <ReportButton type="post" id={postId} />;
}
