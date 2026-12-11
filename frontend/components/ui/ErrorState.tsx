'use client';

import { Button } from './Button';

/**
 * The error state (shell). Distinct from empty and loading: a failed fetch
 * shows this with a retry, never "you have nothing yet".
 */
export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger-bg p-6 text-center"
    >
      <p className="font-display text-lg font-bold text-danger">{title}</p>
      {message && <p className="mt-1 text-sm text-ink">{message}</p>}
      {onRetry && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
