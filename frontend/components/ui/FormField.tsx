import type { ReactNode } from 'react';

/** Shared input styling so every field looks the same. Apply to inputs/selects. */
export const fieldInputClassName =
  'min-h-11 w-full rounded-md border border-field bg-surface px-3 py-2 text-base text-ink focus-visible:border-brand-600 sm:min-h-10 sm:text-sm';

/**
 * A labelled field with hint and error slots (shell, GEN-02). Wrap any input,
 * select or textarea. Pass `error` straight from the backend's `errors[]`.
 */
export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-sm font-medium text-ink"
      >
        {label}
        {required && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
