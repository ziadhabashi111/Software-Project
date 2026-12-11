'use client';

import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button-styles';
import { useAuth } from '@/lib/auth';

/** "Write a post" and "My posts" for travellers; guests and other roles see nothing. */
export function WriteLink() {
  const { user, loading } = useAuth();
  if (loading || !user || user.role !== 'user') return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Link href="/blog/mine" className={buttonClassName('secondary')}>My posts</Link>
      <Link href="/blog/new" className={buttonClassName()}>Write a post</Link>
    </div>
  );
}
