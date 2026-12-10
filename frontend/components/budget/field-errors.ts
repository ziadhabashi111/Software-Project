import { ApiRequestError } from '@/lib/api';

/** The message to show for a failed request. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : 'Could not reach the server. Check your connection and try again.';
}

/** Field name to its first message, for showing errors next to inputs (GEN-02). */
export function fieldMessages(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const item of error.fieldErrors) {
      if (item.messages.length > 0) fields[item.field] = item.messages[0];
    }
  }
  return fields;
}
