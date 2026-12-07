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
