'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage, linkClassName } from '@/components/blog/errors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { resolveReport } from '@/lib/api/blog';
import { formatDate } from '@/lib/format';
import { revalidatePublic } from '@/lib/revalidate';
import type { AdminReportRow, ReportAction, ReportContentType } from '@/lib/types/blog';

const TYPE_LABEL: Record<ReportContentType, string> = {
  post: 'Post',
  comment: 'Comment',
  review: 'Hotel review',
  itinerary: 'Itinerary',
};

/** Where an admin can look at the reported content, when it has its own page. */
function contentHref(row: AdminReportRow): string | null {
  if (row.contentType === 'post') return `/blog/${row.contentId}`;
  if (row.contentType === 'itinerary') return `/itineraries/public/${row.contentId}`;
  return null;
}

const ACTION_TEXT: Record<ReportAction, { title: string; label: string; body: string; done: string }> = {
  dismiss: {
    title: 'Dismiss this report?',
    label: 'Dismiss',
    body: 'Nothing happens to the content. The report is closed.',
    done: 'Report dismissed.',
  },
  hide: {
    title: 'Hide this content?',
    label: 'Hide content',
    body: 'The content is hidden from everyone except its author and administrators. The report is closed.',
    done: 'Content hidden.',
  },
  delete: {
    title: 'Delete this content?',
    label: 'Delete content',
    body: 'The content is removed for good. This cannot be undone. The report is closed.',
    done: 'Content deleted.',
  },
};

/**
 * GEN-10: the queue of open reports. Each one can be dismissed, or its content
 * hidden or deleted, after a confirmation. Every resolution is audited by the
 * backend. Public pages of hidden or deleted content are refreshed at once.
 */
export function ReportsQueue({ rows }: { rows: AdminReportRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState<{ row: AdminReportRow; action: ReportAction } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onConfirm() {
    if (!pending) return;
    const { row, action } = pending;
    setBusy(true);
    try {
      await resolveReport(row.id, action);
      if (action !== 'dismiss') {
        if (row.contentType === 'post') await revalidatePublic('post', row.contentId);
        if (row.contentType === 'itinerary') await revalidatePublic('itinerary', row.contentId);
      }
      toast.show(ACTION_TEXT[action].done, 'success');
      setPending(null);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 409) {
        toast.show('Another administrator already resolved this report.', 'info');
        setPending(null);
        router.refresh();
      } else if (err instanceof ApiRequestError && err.status === 404) {
        toast.show('This report or its content no longer exists.', 'info');
        setPending(null);
        router.refresh();
      } else {
        toast.show(errorMessage(err), 'danger');
      }
    } finally {
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No open reports"
        message="When users report posts, comments, reviews or itineraries, they appear here."
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => {
          const href = contentHref(row);
          return (
            <li key={row.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge tone="warning">{TYPE_LABEL[row.contentType]}</Badge>
                <span>
                  Reported <time dateTime={row.createdAt}>{formatDate(row.createdAt)}</time> by{' '}
                  {row.reporter.name ?? 'a deleted user'}
                  {row.reporter.email && ` (${row.reporter.email})`}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-sm text-ink">{row.reason}</p>
              <p className="mt-2 text-xs text-ink-muted">
                Content id: <code>{row.contentId}</code>
                {href && (
                  <>
                    {' · '}
                    <Link href={href} className={linkClassName} target="_blank" rel="noopener">
                      Open the content
                    </Link>
                  </>
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setPending({ row, action: 'dismiss' })}>
                  Dismiss
                </Button>
                <Button variant="secondary" onClick={() => setPending({ row, action: 'hide' })}>
                  Hide content
                </Button>
                <Button variant="danger" onClick={() => setPending({ row, action: 'delete' })}>
                  Delete content
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={pending !== null}
        title={pending ? ACTION_TEXT[pending.action].title : ''}
        confirmLabel={pending ? ACTION_TEXT[pending.action].label : 'Confirm'}
        confirmVariant={pending?.action === 'dismiss' ? 'primary' : 'danger'}
        busy={busy}
        onConfirm={onConfirm}
        onCancel={() => setPending(null)}
      >
        {pending && ACTION_TEXT[pending.action].body}
      </ConfirmDialog>
    </>
  );
}
