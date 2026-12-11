'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';

/** "Write a post" and "My posts" for travellers; guests and other roles see nothing. */
export function WriteLink() {
  const { user, loading } = useAuth();
  if (loading || !user || user.role !== 'user') return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Link href="/blog/mine">
        <Button variant="secondary">My posts</Button>
      </Link>
      <Link href="/blog/new">
        <Button>Write a post</Button>
      </Link>
    </div>
  );
}
