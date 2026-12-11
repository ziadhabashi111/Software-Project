import type { ReactNode } from 'react';

/** The "nothing here yet" state (shell). Distinct from loading and error. */
export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-field bg-surface px-6 py-10 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {message && <p className="mx-auto mt-2 max-w-prose text-sm text-ink-muted">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
