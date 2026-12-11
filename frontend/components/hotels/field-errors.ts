import { ApiRequestError } from '@/lib/api';

/**
 * The backend's field messages (GEN-02), first one per field. Empty when the
 * error is not about a field.
 */
export function fieldMessages(error: unknown): Record<string, string> {
  if (!(error instanceof ApiRequestError) || error.status !== 400) return {};
  return Object.fromEntries(
    error.fieldErrors.map(({ field, messages }) => [field, messages[0]]),
  );
}
