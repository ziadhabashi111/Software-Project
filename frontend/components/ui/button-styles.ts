import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'signal';

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition duration-100 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0 sm:min-h-10';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white shadow-key hover:bg-brand-700 active:shadow-none',
  secondary:
    'border border-field bg-surface text-ink shadow-key-light hover:bg-brand-50 active:shadow-none',
  danger: 'bg-danger text-white shadow-key hover:brightness-90 active:shadow-none',
  ghost: 'text-brand-700 hover:bg-brand-50',
  signal:
    'bg-signal text-ink shadow-key hover:brightness-105 active:shadow-none',
};

/**
 * The look of a button, for a link that should look like one. It lives outside
 * `Button.tsx` so server components can call it too: never nest a <Button>
 * inside a <Link>, which puts one control inside another.
 */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className?: string,
): string {
  return cn(BASE, VARIANTS[variant], className);
}
