'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { fieldInputClassName, FormField } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import {
  createHotelReview,
  deleteHotelReview,
  updateHotelReview,
} from '@/lib/api/hotel-bookings';
import { formatDate } from '@/lib/format';
import type { HotelReview } from '@/lib/types/hotel-bookings';
import { errorCode, errorMessage, fieldMessages } from './api-error';
import { Notice, Panel } from './Parts';
import { Stars } from './Stars';

const MAX_TEXT = 1000;
const RATINGS = [1, 2, 3, 4, 5];

/**
 * HTL-23: review a completed stay (rating 1 to 5, optional text), then edit
 * or delete that review. One review per reservation; the backend decides
 * whether the stay is completed.
 */
export function ReviewForm({
  reservationId,
  existing,
}: {
  reservationId: string;
  existing: HotelReview | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(existing === null);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.text ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function fail(error: unknown) {
    const code = errorCode(error);
    const fields = fieldMessages(error);
    setErrors(fields);
    if (code === 'REVIEW_EXISTS') {
      setProblem('You have already reviewed this stay. It is shown below.');
      router.refresh();
    } else if (code === 'STAY_NOT_COMPLETED') {
      setProblem('You can review this stay once it is completed.');
    } else if (Object.keys(fields).length > 0) {
      setProblem('Please fix the highlighted fields.');
    } else {
      setProblem(errorMessage(error));
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (rating < 1) found.rating = 'Choose a rating from 1 to 5';
    if (text.length > MAX_TEXT) {
      found.text = `Keep it to ${MAX_TEXT} characters`;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setProblem('Please fix the highlighted fields.');
      return;
    }
    const trimmed = text.trim();
    setBusy(true);
    setProblem(null);
    try {
      if (existing) {
        await updateHotelReview(existing.id, {
          rating,
          text: trimmed === '' ? null : trimmed,
        });
        toast.show('Your review was updated.', 'success');
      } else {
        await createHotelReview(reservationId, {
          rating,
          ...(trimmed === '' ? {} : { text: trimmed }),
        });
        toast.show('Thank you. Your review was posted.', 'success');
      }
      setEditing(false);
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing) return;
    setBusy(true);
    setProblem(null);
    try {
      await deleteHotelReview(existing.id);
      setConfirmDelete(false);
      setRating(0);
      setText('');
      setEditing(true);
      toast.show('Your review was deleted.', 'success');
      router.refresh();
    } catch (error) {
      setConfirmDelete(false);
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (existing && !editing) {
    return (
      <Panel title="Your review">
        <div className="flex flex-wrap items-center gap-2">
          <Stars rating={existing.rating} />
          <span className="text-ink-muted">
            {formatDate(existing.createdAt)}
          </span>
        </div>
        {existing.text && (
          <p className="mt-2 whitespace-pre-line">{existing.text}</p>
        )}
        {existing.isHidden && (
          <div className="mt-3">
            <Notice tone="warning">
              Moderators hid this review, so only you and the admins can see it.
            </Notice>
          </div>
        )}
        {problem && (
          <div className="mt-3">
            <Notice tone="danger">{problem}</Notice>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Edit review
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete review
          </Button>
        </div>
        <ConfirmDialog
          open={confirmDelete}
          title="Delete your review?"
          confirmLabel="Yes, delete review"
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>
            Your rating and text are removed from the hotel&apos;s reviews. This
            cannot be undone.
          </p>
        </ConfirmDialog>
      </Panel>
    );
  }

  return (
    <Panel title={existing ? 'Edit your review' : 'Review your stay'}>
      <form onSubmit={save} noValidate>
        <fieldset className="mb-4">
          <legend className="mb-1 block text-sm font-medium text-ink">
            Rating
            <span className="text-danger" aria-hidden="true">
              {' '}
              *
            </span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {RATINGS.map((value) => (
              <label
                key={value}
                htmlFor={`rating-${value}`}
                className="flex items-center gap-1 rounded-md border border-border px-3 py-2"
              >
                <input
                  id={`rating-${value}`}
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  disabled={busy}
                  onChange={() => setRating(value)}
                />
                {value} {value === 1 ? 'star' : 'stars'}
              </label>
            ))}
          </div>
          {errors.rating && (
            <p role="alert" className="mt-1 text-sm text-danger">
              {errors.rating}
            </p>
          )}
        </fieldset>

        <FormField
          label="Your review"
          htmlFor="review-text"
          hint={`Optional. ${text.length} of ${MAX_TEXT} characters.`}
          error={errors.text}
        >
          <textarea
            id="review-text"
            className={fieldInputClassName}
            rows={5}
            maxLength={MAX_TEXT}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
          />
        </FormField>

        {problem && (
          <div className="mb-4">
            <Notice tone="danger">{problem}</Notice>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" busy={busy}>
            {existing ? 'Save changes' : 'Post review'}
          </Button>
          {existing && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setRating(existing.rating);
                setText(existing.text ?? '');
                setErrors({});
                setProblem(null);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}
