import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { formatDate, type Tone } from '@/lib/format';
import type { RoomNight, RoomStatusView } from '@/lib/types/hotels';
import { nightStatusBadge } from './shared';

const CELL_TONE: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-surface-muted text-ink-muted',
};

const LEGEND: Pick<RoomNight, 'status' | 'reason'>[] = [
  { status: 'Available' },
  { status: 'Booked' },
  { status: 'Blocked', reason: 'BLOCKED' },
  { status: 'Blocked', reason: 'DEACTIVATED' },
  { status: 'Blocked', reason: 'NOT_OFFERED' },
];

/** `YYYY-MM-DD` to a short day label, without passing through the viewer's zone. */
const dayLabel = (date: string) => date.slice(8, 10);

function describe(night: RoomNight): string {
  const badge = nightStatusBadge(night.status, night.reason);
  const ref =
    night.status === 'Booked'
      ? night.reference
        ? ` (${night.reference})`
        : ' (unpaid hold)'
      : '';
  return `${formatDate(night.date)}: ${badge.label}${ref}`;
}

/**
 * HTL-08: each room of one page, night by night. Each cell carries a letter and
 * a full description (title and screen-reader text), so colour is never the only
 * signal. The grid scrolls inside its own box on a phone.
 */
export function StatusCalendar({ view }: { view: RoomStatusView }) {
  if (view.rooms.length === 0) {
    return (
      <EmptyState
        title={view.total === 0 ? 'No rooms yet' : 'No rooms on this page'}
        message={
          view.total === 0
            ? 'Add rooms on the Rooms tab to see their status here.'
            : 'Go back to the first page.'
        }
      />
    );
  }
  const dates = view.rooms[0].nights.map((n) => n.date);

  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-2" aria-label="Legend">
        {LEGEND.map((item) => {
          const badge = nightStatusBadge(item.status, item.reason);
          return (
            <li key={badge.label}>
              <Badge tone={badge.tone}>{`${badge.short} = ${badge.label}`}</Badge>
            </li>
          );
        })}
      </ul>
      <div className="relative overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="border-collapse text-xs">
          <caption className="sr-only">
            Room status from {formatDate(view.from)} to {formatDate(view.to)}
          </caption>
          <thead className="bg-surface-muted text-ink-muted">
            <tr>
              <th scope="col" className="sticky left-0 bg-surface-muted px-3 py-2 text-left font-medium">
                Room
              </th>
              {dates.map((date) => (
                <th key={date} scope="col" className="px-1 py-2 text-center font-medium">
                  <abbr title={formatDate(date)} className="no-underline">
                    {dayLabel(date)}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rooms.map((room) => (
              <tr key={room.roomId} className="border-t border-border">
                <th scope="row" className="sticky left-0 bg-surface px-3 py-2 text-left font-medium text-ink">
                  {room.name}
                </th>
                {room.nights.map((night) => {
                  const badge = nightStatusBadge(night.status, night.reason);
                  const text = describe(night);
                  return (
                    <td key={night.date} className="p-0.5 text-center">
                      <span
                        title={text}
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded font-semibold',
                          CELL_TONE[badge.tone],
                        )}
                      >
                        <span aria-hidden="true">{badge.short}</span>
                        <span className="sr-only">{text}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        Hover or long-press a night to see the reservation reference.
      </p>
    </>
  );
}