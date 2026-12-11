import { ApiRequestError } from '@/lib/api';

/** The message to show for a failed request. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 429) return 'Too many requests. Please wait a moment and try again.';
    if (error.status >= 500) return 'The server had a problem. Please try again.';
    return error.message;
  }
  return 'Could not reach the server. Check your connection and try again.';
}

/** Field path to its first message, to show next to the input (GEN-02). */
export function fieldMessages(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const item of error.fieldErrors) {
      const field = item.field.replace(/\.\d+$/, '');
      if (item.messages.length > 0 && !fields[field]) {
        fields[field] = item.messages[0];
      }
    }
  }
  return fields;
}

export const linkClassName = 'text-brand-700 hover:underline';
export const pageTitleClassName = 'text-2xl font-semibold text-ink';
export const sectionTitleClassName = 'text-lg font-semibold text-ink';
export const textareaClassName =
  'min-h-11 w-full rounded-md border border-field bg-surface px-3 py-2 text-base text-ink focus-visible:border-brand-600 sm:min-h-10 sm:text-sm';
