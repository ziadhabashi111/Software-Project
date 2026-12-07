import { ApiRequestError } from '@/lib/api';

/**
 * Reads the backend's error shape (message, code, field errors).
 * Temporary: replace with the shell's helper in lib/api.ts when it lands.
 */
export interface ReadableError {
  status: number;
  message: string;
  code: string | null;
  /** Field path (for example `passengers.0.type`) to its first message. */
  fields: Record<string, string>;
}

interface BackendErrorBody {
  message?: string | string[];
  code?: string;
  errors?: { field: string; messages: string[] }[];
}

export function readApiError(error: unknown): ReadableError {
  if (!(error instanceof ApiRequestError)) {
    return {
      status: 0,
      message: 'Could not reach the server. Check your connection and retry.',
      code: null,
      fields: {},
    };
  }
  const body = (error.body ?? {}) as BackendErrorBody;
  const fields: Record<string, string> = {};
  for (const item of body.errors ?? []) {
    if (item.messages.length > 0) fields[item.field] = item.messages[0];
  }
  return {
    status: error.status,
    message: error.message,
    code: body.code ?? null,
    fields,
  };
}

/** Where a guest is sent to log in and come back (ACC-10). */
export function loginHref(returnTo: string): string {
  return `/login?next=${encodeURIComponent(returnTo)}`;
}
