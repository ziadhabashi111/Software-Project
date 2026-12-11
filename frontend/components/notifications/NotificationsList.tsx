'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api/notifications';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import type { AppNotification } from '@/lib/types/notifications';

const FAILED = 'We could not update your notifications. Please try again.';

/**
 * GEN-01: my notifications with "Mark as read" per item and "Mark all as
 * read". Unread ones stand out in weight and with a label, not colour alone.
 * After a change the page re-reads the list from the server.
 */
export function NotificationsList({ items }: { items: AppNotification[] }) {
  const router = useRouter();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const unread = items.filter((n) => !n.read).length;

  async function markOne(id: string) {
    setBusyId(id);
    try {
      await markNotificationRead(id);
      router.refresh();
    } catch {
      toast.show(FAILED, 'danger');
    } finally {
      setBusyId(null);
    }
  }

  async function markAll() {
    setBusyAll(true);
    try {
      const { updated } = await markAllNotificationsRead();
      toast.show(
        updated === 1
          ? '1 notification marked as read.'
          : `${updated} notifications marked as read.`,
        'success',
      );
      router.refresh();
    } catch {
      toast.show(FAILED, 'danger');
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-muted">
          {unread === 0
            ? 'Everything on this page is read.'
            : `${unread} unread on this page.`}
        </p>
        <Button variant="secondary" busy={busyAll} onClick={markAll}>
          Mark all as read
        </Button>
      </div>
      <ul className="m-0 list-none space-y-2 p-0">
        {items.map((n) => (
          <li
            key={n.id}
            className={cn(
              'flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border p-4 text-sm',
              n.read ? 'bg-surface text-ink-muted' : 'bg-surface-muted text-ink',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className={n.read ? '' : 'font-semibold'}>
                {!n.read && <span className="sr-only">Unread: </span>}
                {n.message}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {formatDateTime(n.createdAt)}
              </p>
            </div>
            {!n.read && (
              <Button
                variant="ghost"
                busy={busyId === n.id}
                onClick={() => markOne(n.id)}
              >
                Mark as read
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
