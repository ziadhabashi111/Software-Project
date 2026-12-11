import { ApiRequestError } from '@/lib/api';

/** The message to show for a failed request. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : 'Could not reach the server. Check your connection and try again.';
}

/** Field path (for example `passengers.0.type`) to its first message (GEN-02). */
export function fieldMessages(error: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const item of error.fieldErrors) {
      if (item.messages.length > 0) fields[item.field] = item.messages[0];
    }
  }
  return fields;
}

/**
 * One line for an action with no form: the first field message when the
 * backend sent field errors (its `message` is then only "Validation failed"),
 * otherwise the message.
 */
export function actionError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    const first = error.fieldErrors.find((item) => item.messages.length > 0);
    if (first) return first.messages[0];
  }
  return errorMessage(error);
}

/** The backend's machine-readable reason, if any. Branch on this, never on text. */
export function errorCode(error: unknown): string | undefined {
  return error instanceof ApiRequestError ? error.code : undefined;
}
