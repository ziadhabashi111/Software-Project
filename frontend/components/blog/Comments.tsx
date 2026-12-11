'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ReportButton } from '@/components/report/ReportButton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField } from '@/components/ui/FormField';
import { Loading } from '@/components/ui/Loading';
import { useToast } from '@/components/ui/Toast';
import {
  addComment,
  deleteComment,
  listComments,
  updateComment,
} from '@/lib/api/blog';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { revalidatePublic } from '@/lib/revalidate';
import { loginHref } from '@/lib/routes';
import { POST_LIMITS, type CommentView } from '@/lib/types/blog';
import {
  errorMessage,
  fieldMessages,
  linkClassName,
  sectionTitleClassName,
  textareaClassName,
} from './errors';

/**
 * Comments on a published post (BLG-05, BLG-07). A client island: it loads
 * after mount so the post page stays static, oldest first, 10 per page with
 * "Show more". Travellers add comments and edit or delete their own; anyone
 * signed in as a traveller can report someone else's (GEN-09).
 */
export function Comments({ postId }: { postId: string }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CommentView[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  const [moreBusy, setMoreBusy] = useState(false);

  const loadPage = useCallback(
    async (next: number) => {
      const data = await listComments(postId, next);
      setItems((current) => {
        const base = next === 1 ? [] : current;
        const seen = new Set(base.map((c) => c.id));
        return [...base, ...data.items.filter((c) => !seen.has(c.id))];
      });
      setTotal(data.total);
      setPage(next);
    },
    [postId],
  );

  const reload = useCallback(() => {
    setState('loading');
    loadPage(1)
      .then(() => setState('ready'))
      .catch(() => setState('error'));
  }, [loadPage]);

  useEffect(() => {
    reload();
  }, [reload, user?.id]);

  async function onMore() {
    setMoreBusy(true);
    try {
      await loadPage(page + 1);
    } catch {
      setState('error');
    } finally {
      setMoreBusy(false);
    }
  }

  function onAdded(comment: CommentView) {
    setItems((current) => [...current, comment]);
    setTotal((n) => n + 1);
  }

  function onChanged(comment: CommentView) {
    setItems((current) => current.map((c) => (c.id === comment.id ? comment : c)));
  }

  function onDeleted(id: string) {
    setItems((current) => current.filter((c) => c.id !== id));
    setTotal((n) => Math.max(0, n - 1));
  }

  const hasMore = items.length < total;

  return (
    <section aria-labelledby="comments-title" className="mt-8">
      <h2 id="comments-title" className={sectionTitleClassName}>
        Comments {state === 'ready' && <span className="text-ink-muted">({total})</span>}
      </h2>
      <div className="mt-3">
        {state === 'loading' && <Loading label="Loading comments…" />}
        {state === 'error' && (
          <ErrorState message="We could not load the comments." onRetry={reload} />
        )}
        {state === 'ready' &&
          (items.length === 0 ? (
            <EmptyState title="No comments yet" message="Be the first to comment." />
          ) : (
            <ol className="flex flex-col gap-3">
              {items.map((comment) => (
                <CommentItem
                  key={comment.id}
                  postId={postId}
                  comment={comment}
                  mine={!!user && comment.author.id === user.id}
                  onChanged={onChanged}
                  onDeleted={onDeleted}
                />
              ))}
            </ol>
          ))}
        {state === 'ready' && hasMore && (
          <div className="mt-3">
            <Button variant="secondary" onClick={onMore} busy={moreBusy}>
              Show more comments
            </Button>
          </div>
        )}
      </div>
      <CommentForm postId={postId} onAdded={onAdded} />
    </section>
  );
}

function CommentForm({
  postId,
  onAdded,
}: {
  postId: string;
  onAdded: (comment: CommentView) => void;
}) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (loading) return null;
  if (!user) {
    return (
      <p className="mt-4 text-sm text-ink-muted">
        <Link href={loginHref(pathname)} className={linkClassName}>
          Log in
        </Link>{' '}
        to comment.
      </p>
    );
  }
  if (user.role !== 'user') return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) {
      setError('Comment cannot be empty.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const comment = await addComment(postId, text);
      onAdded(comment);
      setBody('');
      toast.show('Comment added.', 'success');
      void revalidatePublic('post', postId);
    } catch (err) {
      setError(fieldMessages(err).body ?? errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4" noValidate>
      <FormField
        label="Add a comment"
        htmlFor="new-comment"
        error={error}
        hint={`${body.length}/${POST_LIMITS.comment} characters`}
      >
        <textarea
          id="new-comment"
          rows={3}
          maxLength={POST_LIMITS.comment}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'new-comment-error' : undefined}
          className={textareaClassName}
        />
      </FormField>
      <Button type="submit" busy={busy}>
        Post comment
      </Button>
    </form>
  );
}

function CommentItem({
  postId,
  comment,
  mine,
  onChanged,
  onDeleted,
}: {
  postId: string;
  comment: CommentView;
  mine: boolean;
  onChanged: (comment: CommentView) => void;
  onDeleted: (id: string) => void;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fieldId = `comment-edit-${comment.id}`;

  async function onSave(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      setError('Comment cannot be empty.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      onChanged(await updateComment(comment.id, text));
      setEditing(false);
      toast.show('Comment updated.', 'success');
    } catch (err) {
      setError(fieldMessages(err).body ?? errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    setBusy(true);
    try {
      await deleteComment(comment.id);
      setConfirmOpen(false);
      onDeleted(comment.id);
      toast.show('Comment deleted.', 'success');
      void revalidatePublic('post', postId);
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        {comment.author.id ? (
          <Link href={`/blog/authors/${comment.author.id}`} className={linkClassName}>
            {comment.author.name}
          </Link>
        ) : (
          <span>Deleted user</span>
        )}
        <span>·</span>
        <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
        {comment.editedAt && <span>(edited)</span>}
        {comment.isHidden && <Badge tone="warning">Hidden by a moderator</Badge>}
      </div>
      {editing ? (
        <form onSubmit={onSave} className="mt-2" noValidate>
          <FormField label="Edit your comment" htmlFor={fieldId} error={error}>
            <textarea
              id={fieldId}
              rows={3}
              maxLength={POST_LIMITS.comment}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className={textareaClassName}
            />
          </FormField>
          <div className="flex gap-2">
            <Button type="submit" busy={busy}>
              Save
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setDraft(comment.body);
                setError(undefined);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-1 whitespace-pre-line break-words text-sm text-ink">{comment.body}</p>
      )}
      {!editing && (
        <div className="mt-2 flex gap-3">
          {mine ? (
            <>
              <button
                type="button"
                className="text-xs text-brand-700 hover:underline"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
              <button
                type="button"
                className="text-xs text-danger hover:underline"
                onClick={() => setConfirmOpen(true)}
              >
                Delete
              </button>
            </>
          ) : (
            comment.author.id && <ReportButton type="comment" id={comment.id} />
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Delete this comment?"
        confirmLabel="Delete comment"
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setConfirmOpen(false)}
      >
        Your comment is removed for good. This cannot be undone.
      </ConfirmDialog>
    </li>
  );
}
