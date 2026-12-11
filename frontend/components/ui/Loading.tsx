/** The loading state (shell). Distinct from empty and error. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p
      role="status"
      aria-busy="true"
      className="flex items-center gap-2 p-6 text-sm text-ink-muted"
    >
      <span
        aria-hidden="true"
        className="size-4 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600"
      />
      {label}
    </p>
  );
}
