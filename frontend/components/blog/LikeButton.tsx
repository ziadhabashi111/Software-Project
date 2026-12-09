'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { getPostForViewer, likePost, unlikePost } from '@/lib/api/blog';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/routes';
import { errorMessage } from './errors';

/**
 * Like or unlike a post (BLG-06). A client island inside the static post page:
 * the page shows the cached count, and this reads the viewer's own like and
 * the live count after mount. One like per user per post is enforced by the
 * backend; ALREADY_LIKED just means we were out of date.
 */
export function LikeButton({
  postId,
  initialCount,
}: {
  postId: string;
  initialCount: number;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    getPostForViewer(postId)
      .then((post) => {
        if (cancelled) return;
        setCount(post.likeCount);
        setLiked(post.likedByMe === true);
      })
      .catch(() => {
        // Keep the cached count; the button still works.
      });
    return () => {
      cancelled = true;
    };
  }, [postId, loading, user]);

  const canLike = !!user && user.role === 'user';

  async function onToggle() {
    if (!user) {
      router.push(loginHref(pathname));
      return;
    }
    setBusy(true);
    try {
      const state = liked ? await unlikePost(postId) : await likePost(postId);
      setLiked(state.liked);
      setCount(state.likeCount);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'ALREADY_LIKED') {
        setLiked(true);
      } else if (err instanceof ApiRequestError && err.status === 404 && liked) {
        setLiked(false);
      } else {
        toast.show(errorMessage(err), 'danger');
      }
    } finally {
      setBusy(false);
    }
  }

  const label = `${count} ${count === 1 ? 'like' : 'likes'}`;

  if (!loading && user && !canLike) {
    return <span className="text-sm text-ink-muted">{label}</span>;
  }

  return (
    <Button
      variant={liked ? 'primary' : 'secondary'}
      onClick={onToggle}
      busy={busy}
      disabled={loading}
      aria-pressed={liked}
      aria-label={liked ? `Unlike this post (${label})` : `Like this post (${label})`}
    >
      {liked ? 'Liked' : 'Like'} · {label}
    </Button>
  );
}
