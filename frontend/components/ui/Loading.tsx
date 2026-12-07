/** The loading state (shell). Distinct from empty and error. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p
      role="status"
      aria-busy="true"
      className="flex items-center gap-2 p-6 text-sm text-ink-muted"
    >
      {label}
    </p>
  );
}
