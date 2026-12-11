'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { deletePost } from '@/lib/api/blog';
import { formatDate } from '@/lib/format';
import { revalidatePublic } from '@/lib/revalidate';
import type { MyPostRow } from '@/lib/types/blog';
import { errorMessage, linkClassName } from './errors';
import { PostCounts } from './PostList';

export function PostStatusBadges({ status, isHidden }: { status: MyPostRow['status']; isHidden: boolean }) {
  return (
    <span className="flex flex-wrap gap-1">
      <Badge tone={status === 'published' ? 'success' : 'neutral'}>
        {status === 'published' ? 'Published' : 'Draft'}
      </Badge>
      {isHidden && <Badge tone="warning">Hidden by a moderator</Badge>}
    </span>
  );
}

/** BLG-03: my posts with drafts; edit, view and delete (with confirmation). */
export function MyPostsTable({ rows, filtered }: { rows: MyPostRow[]; filtered: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<MyPostRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!target) return;
    setBusy(true);
    try {
      await deletePost(target.id);
      toast.show(`“${target.title}” was deleted.`, 'success');
      if (target.status === 'published') await revalidatePublic('post', target.id);
      setTarget(null);
      router.refresh();
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<MyPostRow>[] = [
    {
      header: 'Title',
      cell: (row) => (
        <Link href={`/blog/mine/${row.id}`} className={linkClassName}>
          {row.title}
        </Link>
      ),
    },
    { header: 'Status', cell: (row) => <PostStatusBadges status={row.status} isHidden={row.isHidden} /> },
    { header: 'Date', cell: (row) => formatDate(row.date) },
    {
      header: 'Activity',
      cell: (row) => <PostCounts likeCount={row.likeCount} commentCount={row.commentCount} />,
    },
    {
      header: 'Actions',
      cell: (row) => (
        <span className="flex flex-wrap gap-3">
          <Link href={`/blog/mine/${row.id}`} className={linkClassName}>
            Edit
          </Link>
          {row.status === 'published' && !row.isHidden && (
            <Link href={`/blog/${row.id}`} className={linkClassName}>
              View
            </Link>
          )}
          <button
            type="button"
            className="text-danger hover:underline"
            onClick={() => setTarget(row)}
          >
            Delete
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={rows}
        keyFor={(row) => row.id}
        empty={
          <EmptyState
            title={filtered ? 'No posts here' : 'You have not written any posts yet'}
            message={filtered ? 'Try another filter.' : 'Share a trip story or a tip with other travellers.'}
            action={
              <Link href="/blog/new">
                <Button>Write a post</Button>
              </Link>
            }
          />
        }
      />
      <ConfirmDialog
        open={target !== null}
        title="Delete this post?"
        confirmLabel="Delete post"
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setTarget(null)}
      >
        “{target?.title}” is deleted with its comments, likes and images. This
        cannot be undone.
      </ConfirmDialog>
    </>
  );
}
