'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  getUnreadCount,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '@/lib/api/notifications';
import type { AppNotification } from '@/lib/types/notifications';

export function NotificationBell() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [error, setError] = useState(false);

  // Load the unread count once, when the bell first appears
  useEffect(() => {
    getUnreadCount()
      .then((data) => setCount(data.count))
      .catch(() => {});
  }, []);

  // Load the list each time the bell is opened
  useEffect(() => {
    if (open) {
      setError(false);
      getNotifications(1)
        .then((data) => setNotifications(data.items))
        .catch(() => setError(true));
    }
  }, [open]);

  function handleMarkRead(id: string) {
    markNotificationRead(id)
      .then((updated) => {
        setNotifications((list) => list.map((n) => (n.id === id ? updated : n)));
        return getUnreadCount();
      })
      .then((data) => setCount(data.count))
      .catch(() => setError(true));
  }

  function handleMarkAll() {
    markAllNotificationsRead()
      .then(() => {
        setNotifications((list) => list.map((n) => ({ ...n, read: true })));
        setCount(0);
      })
      .catch(() => setError(true));
  }

  return (
    <div className="relative text-ink-muted">
      <button 
        onClick={() => setOpen(!open)}
        aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        aria-expanded={open}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-md hover:bg-brand-50 hover:text-ink"
    >
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {count > 0 && (
            <span className="ml-1 rounded-full bg-danger px-2 text-xs text-white">
        {count}
       </span>
  )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-50 mt-2 max-h-96 origin-top animate-tip-in overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-4 text-ink shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-80">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="font-semibold">Notifications</span>
            <button onClick={handleMarkAll} className="text-sm underline">
              Mark all as read
            </button>
          </div>

          {error && (
            <p className="py-2 text-sm text-danger">
              Something went wrong. Please try again.
            </p>
          )}

          {!error && notifications.length === 0 && (
            <p className="py-2 text-sm">No notifications yet.</p>
          )}

          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-2 border-b border-border py-2 text-sm ${
                n.read ? 'opacity-60' : 'font-medium'
              }`}
            >
              <span className="min-w-0 break-words">{n.message}</span>
              {!n.read && (
                <button
                  onClick={() => handleMarkRead(n.id)}
                  className="shrink-0 text-xs underline"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="mt-2 block text-center text-sm text-brand-700 hover:underline"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}