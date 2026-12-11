'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  moderateContent,
  type ModerationMode,
} from '@/lib/api/admin-content';
import { revalidatePublic } from '@/lib/revalidate';
import type { ReportContentType } from '@/lib/types/blog';

const LABELS: Record<ReportContentType, string> = {
  post: 'post',
  comment: 'comment',
  review: 'review',
  itinerary: 'itinerary',
};

/** Where to go after deleting the item whose own page is open. */
const LISTING: Partial<Record<ReportContentType, string>> = {
  post: '/blog',
  itinerary: '/itineraries/public',
};

/**
 * GEN-10: an admin hides or deletes this item directly, without a report.
 * Shown in place of the report button for admins. Both ask first (GEN-03);
 * the backend audits each action (GEN-07). Hidden content stays visible to
 * its author and admins, so the admin still sees it after hiding.
 */
export function AdminModerateButtons({
  type,
  id,
}: {
  type: ReportContentType;
  id: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [pending, setPending] = useState<ModerationMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<ModerationMode | null>(null);
  const label = LABELS[type];

  async function confirm() {
    if (!pending) return;
    const mode = pending;
    setBusy(true);
    try {
      await moderateContent(type, id, mode);
      if (type === 'post' || type === 'itinerary') {
        await revalidatePublic(type, id);
      }
      toast.show(
        mode === 'hide'
          ? `The ${label} is hidden. Only its author and admins can see it.`
          : `The ${label} was deleted.`,
        'success',
      );
      setPending(null);
      setDone(mode);
      const listing = LISTING[type];
      if (mode === 'delete' && listing && pathname.includes(id)) {
        router.push(listing);
      } else {
        router.refresh();
      }
    } catch (error) {
      setPending(null);
      toast.show(
        error instanceof ApiRequestError && error.status === 404
          ? `This ${label} no longer exists.`
          : error instanceof ApiRequestError
            ? error.message
            : 'Could not reach the server. Check your connection and try again.',
        'danger',
      );
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <span className="text-xs text-ink-muted">
        {done === 'hide' ? 'Hidden by you' : 'Deleted'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={() => setPending('hide')}
        className="text-xs text-ink-muted hover:text-ink hover:underline"
      >
        Hide
      </button>
      <button
        type="button"
        onClick={() => setPending('delete')}
        className="text-xs text-danger hover:underline"
      >
        Delete
      </button>
      <ConfirmDialog
        open={pending !== null}
        title={pending === 'delete' ? `Delete this ${label}?` : `Hide this ${label}?`}
        confirmLabel={pending === 'delete' ? 'Delete' : 'Hide'}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        {pending === 'delete'
          ? `The ${label} is removed for everyone. This cannot be undone.`
          : `The ${label} disappears for everyone except its author and admins.`}{' '}
        The action is recorded in the audit log.
      </ConfirmDialog>
    </span>
  );
}
