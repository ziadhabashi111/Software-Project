'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import { HOTEL_LIMITS } from '@/lib/types/hotels';
import { checkRange, daysBetween } from './shared';

/** HTL-08: choose the period of the room status calendar. The URL holds it. */
export function PeriodPicker({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem =
      checkRange(start, end) ??
      (daysBetween(start, end) + 1 > HOTEL_LIMITS.calendarNights
        ? `Choose at most ${HOTEL_LIMITS.calendarNights} days.`
        : null);
    setError(problem ?? undefined);
    if (problem) return;
    router.push(`/hotel-moderator/calendar?${new URLSearchParams({ from: start, to: end })}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mb-4 flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="period-from" className="mb-1 block text-xs font-medium text-ink">
            From
          </label>
          <input
            id="period-from"
            type="date"
            className={fieldInputClassName}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="period-to" className="mb-1 block text-xs font-medium text-ink">
            To (included)
          </label>
          <input
            id="period-to"
            type="date"
            className={fieldInputClassName}
            value={end}
            min={start || undefined}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary">
          Show
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}