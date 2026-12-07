/** Temporary: move to the shell's lib/format.ts when it lands. */
export function money(amount: number | null | undefined, currency: string) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '-';
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    amount,
  );
}

export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

const STATUS_TEXT: Record<string, string> = {
  PENDING: 'Pending',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
  SUCCEEDED: 'Paid',
};

/** Payment and refund statuses as the user reads them; unknown or missing is a dash. */
export function moneyStatus(status: string | null | undefined): string {
  if (!status) return '-';
  return (
    STATUS_TEXT[status] ?? status.charAt(0) + status.slice(1).toLowerCase()
  );
}

/** An ISO instant in the viewer's own zone (for "paid on", "cancelled on"). */
export function dateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}
