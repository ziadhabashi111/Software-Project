import { ApiRequestError } from '@/lib/api';

/** The message to show for a failed request. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : 'Could not reach the server. Check your connection and try again.';
}

/** The error `code` of a failed request, if the backend sent one. */
export function errorCode(error: unknown): string | undefined {
  return error instanceof ApiRequestError ? error.code : undefined;
}

/** Field path (for example `rooms.0.adults`) to its first message (GEN-02). */
export function fieldMessages(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const item of error.fieldErrors) {
      if (item.messages.length > 0) fields[item.field] = item.messages[0];
    }
  }
  return fields;
}
