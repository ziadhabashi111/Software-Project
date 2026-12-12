/**
 * The single place client components talk to the REST API (shell).
 * - Auth tokens live in httpOnly cookies set by the backend, so we only send
 *   `credentials: 'include'`. Never read or store tokens in localStorage/sessionStorage.
 * - Never talk to MongoDB, Stripe secrets or FXRatesAPI from the frontend.
 * - Session refresh happens in ONE place here (a single shared promise); a
 *   second concurrent refresh would revoke the whole session.
 * Server components use `serverApi()` in `lib/api.server.ts`, not this file.
 */
export const API_URL =
  // Deployed, the browser uses `/api` on our own origin (next.config.ts), so
  // the cookies reach server components too. On the server that path has no
  // host, so it calls the backend directly. Locally BACKEND_URL is not set.
  typeof window === 'undefined' && process.env.BACKEND_URL
    ? `${process.env.BACKEND_URL.replace(/\/+$/, '')}/api`
    : (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api');

/** The one error shape the backend returns (see all-exceptions.filter.ts). */
export interface ApiError {
  statusCode: number;
  error: string;
  message: string | string[];
  /** Field-level validation messages (GEN-02). */
  errors?: { field: string; messages: string[] }[];
  /** Machine-readable reason. Branch on this, never on the message text. */
  code?: string;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiError | null,
  ) {
    super(
      Array.isArray(body?.message)
        ? body.message.join(', ')
        : (body?.message ?? `Request failed with status ${status}`),
    );
    this.name = 'ApiRequestError';
  }

  /** The machine-readable reason, if any. */
  get code(): string | undefined {
    return this.body?.code;
  }

  /** Field path -> its messages, for showing errors next to inputs (GEN-02). */
  get fieldErrors(): { field: string; messages: string[] }[] {
    return this.body?.errors ?? [];
  }
}

export interface ApiOptions {
  /** Try one refresh on a 401 (default true). The refresh call sets it false. */
  retryOn401?: boolean;
  /**
   * On a failed refresh or a forced-password-change, send the browser to the
   * right page (default true). The auth probe passes false so a guest on a
   * public page is not bounced to login.
   */
  redirect?: boolean;
}

/** Auth endpoints must never trigger the refresh-then-retry loop. */
function isAuthCall(path: string): boolean {
  return (
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/register') ||
    path.startsWith('/auth/refresh') ||
    path.startsWith('/auth/logout')
  );
}

let refreshInFlight: Promise<boolean> | null = null;

/** All concurrent 401s wait on the same refresh call, then retry once. */
function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false);
    void refreshInFlight.finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function toLogin(): void {
  if (typeof window === 'undefined') return;
  const next = window.location.pathname + window.location.search;
  window.location.assign(`/login?next=${encodeURIComponent(next)}`);
}

const PASSWORD_PAGE = '/account/change-password';

function toPasswordChange(): void {
  if (typeof window === 'undefined') return;
  // Already there: the header's own requests are refused too until the new
  // password is saved, and going again would reload the page without end.
  if (window.location.pathname === PASSWORD_PAGE) return;
  window.location.assign(PASSWORD_PAGE);
}

async function request(
  path: string,
  init: RequestInit,
  options: ApiOptions,
): Promise<Response> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      // Let the browser set the multipart boundary for uploads (GEN-08).
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
  });

  if (
    res.status === 401 &&
    options.retryOn401 !== false &&
    !isAuthCall(path)
  ) {
    const ok = await refreshSession();
    if (ok) return request(path, init, { ...options, retryOn401: false });
    if (options.redirect !== false) toLogin();
  }
  return res;
}

/**
 * Fetch JSON. Returns `undefined` for a 204 (the ~15 endpoints that answer
 * with no body). Throws `ApiRequestError` on any non-2xx, carrying the
 * backend's `message`, `code` and field `errors`.
 */
export async function api<T>(
  path: string,
  init: RequestInit = {},
  options: ApiOptions = {},
): Promise<T> {
  const res = await request(path, init, options);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    if (
      res.status === 403 &&
      body?.code === 'PASSWORD_CHANGE_REQUIRED' &&
      options.redirect !== false
    ) {
      toPasswordChange();
    }
    throw new ApiRequestError(res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Download a file (e-ticket PDF, itinerary PDF, airline CSV export). Returns
 * the blob and the filename the backend set in Content-Disposition.
 */
export async function apiBlob(
  path: string,
  init: RequestInit = {},
  options: ApiOptions = {},
): Promise<{ blob: Blob; filename: string }> {
  const res = await request(path, init, options);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(res.status, body);
  }
  const named = /filename="?([^"]+)"?/.exec(
    res.headers.get('Content-Disposition') ?? '',
  );
  return { blob: await res.blob(), filename: named?.[1] ?? 'download' };
}
