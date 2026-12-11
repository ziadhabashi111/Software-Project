'use client';

import { useEffect, useState } from 'react';
import { Notice } from './BookingParts';

/**
 * Time left on the seat hold (FLT-22), counted from the backend's expiry
 * timestamp. Calls onExpired once when it reaches zero.
 */
export function HoldCountdown({
  expiresAt,
  onExpired,
}: {
  expiresAt: string;
  onExpired: () => void;
}) {
  const deadline = new Date(expiresAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const expired = left === 0;

  useEffect(() => {
    if (expired) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expired]);

  useEffect(() => {
    if (expired) onExpired();
  }, [expired, onExpired]);

  const minutes = String(Math.floor(left / 60)).padStart(2, '0');
  const seconds = String(left % 60).padStart(2, '0');
  return (
    <Notice tone={left <= 60 ? 'warning' : 'info'}>
      <span role="timer" aria-live="off" suppressHydrationWarning>
        Your seats are held for{' '}
        <strong className="tabular-nums">
          {minutes}:{seconds}
        </strong>
      </span>
    </Notice>
  );
}
