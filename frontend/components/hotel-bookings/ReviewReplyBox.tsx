'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  removeReviewReply,
  replyToReview,
} from '@/lib/api/hotel-review-replies';
import { formatDate } from '@/lib/format';
import type { ReviewReply } from '@/lib/types/hotel-bookings';
import { errorMessage, fieldMessages } from './api-error';

const MAX = 1000;

/** What to tell the moderator when the backend refuses, by status. */
function refusal(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 403) return 'This review is not about your hotel.';
    if (error.status === 404) {
      return 'This review is no longer available. It may have been hidden or deleted.';
    }
  }
  return errorMessage(error);
}

/**
 * HTL-26: the hotel's reply to one review. Shows the reply with Edit and
 * Remove, or a box to write one. Guests see the reply as the hotel's answer,
 * without the moderator's name. Removing asks first (GEN-03). After a change
 * the page re-reads the reviews from the server.
 */
export function ReviewReplyBox({
  reviewId,
  reply,
}: {
  reviewId: string;
  reply: ReviewReply | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(reply === null);
  const [text, setText] = useState(reply?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const fieldId = `reply-${reviewId}`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Write a reply');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await replyToReview(reviewId, trimmed);
      toast.show(reply ? 'Your reply was updated.' : 'Your reply was posted.', 'success');
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(fieldMessages(err).text ?? refusal(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeReviewReply(reviewId);
      toast.show('Your reply was removed.', 'success');
      setConfirming(false);
      setText('');
      setEditing(true);
      router.refresh();
    } catch (err) {
      setConfirming(false);
      toast.show(refusal(err), 'danger');
    } finally {
      setBusy(false);
    }
  }

  if (reply && !editing) {
    return (
      <div className="mt-3 rounded-md border border-border bg-surface-muted p-3">
        <p className="font-medium">
          Your reply{' '}
          <span className="font-normal text-ink-muted">
            {formatDate(reply.editedAt ?? reply.repliedAt)}
            {reply.editedAt ? ' (edited)' : ''}
          </span>
        </p>
        <p className="mt-1 whitespace-pre-line">{reply.text}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setText(reply.text);
              setError(undefined);
              setEditing(true);
            }}
          >
            Edit reply
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            Remove reply
          </Button>
        </div>
        <ConfirmDialog
          open={confirming}
          title="Remove your reply?"
          confirmLabel="Remove reply"
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        >
          Guests will no longer see the hotel&apos;s answer to this review. You
          can write a new reply afterwards.
        </ConfirmDialog>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3" noValidate>
      <FormField
        label={reply ? 'Edit your reply' : 'Reply as the hotel'}
        htmlFor={fieldId}
        error={error}
        hint={`${text.trim().length} / ${MAX} characters. Guests see it as the hotel's answer.`}
      >
        <textarea
          id={fieldId}
          rows={3}
          maxLength={MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={fieldInputClassName}
        />
      </FormField>
      <div className="-mt-2 flex flex-wrap gap-2">
        <Button type="submit" busy={busy}>
          {reply ? 'Save reply' : 'Post reply'}
        </Button>
        {reply && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setText(reply.text);
              setError(undefined);
              setEditing(false);
            }}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
