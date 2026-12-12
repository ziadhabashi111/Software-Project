/** The body of any API answer, read by the seed script only. */
export type Json = Record<string, unknown>;

/**
 * One signed-in browser, as far as the API can tell: it keeps the httpOnly
 * cookies and sends them back. The seed goes through the real API so that
 * validation, ownership, inventory and notifications all apply.
 */
export class ApiClient {
  private readonly cookies = new Map<string, string>();

  constructor(
    private readonly baseUrl: string,
    readonly label = 'guest',
  ) {}

  async login(email: string, password: string): Promise<this> {
    await this.post('/auth/login', { email, password });
    return this;
  }

  get<T = Json>(path: string): Promise<T> {
    return this.send<T>('GET', path);
  }
  post<T = Json>(path: string, body?: unknown): Promise<T> {
    return this.send<T>('POST', path, body);
  }
  put<T = Json>(path: string, body?: unknown): Promise<T> {
    return this.send<T>('PUT', path, body);
  }
  patch<T = Json>(path: string, body?: unknown): Promise<T> {
    return this.send<T>('PATCH', path, body);
  }

  /** The `Cookie` header of this session (S1, the prepared inactive one). */
  cookieHeader(): string {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  async send<T>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<T> {
    const raw = body instanceof FormData || typeof body === 'string';
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined && !(body instanceof FormData)
          ? { 'content-type': 'application/json' }
          : {}),
        cookie: this.cookieHeader(),
        ...headers,
      },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const at = pair.indexOf('=');
      const value = pair.slice(at + 1);
      if (value) this.cookies.set(pair.slice(0, at), value);
      else this.cookies.delete(pair.slice(0, at));
    }
    const text = await res.text();
    if (!res.ok) {
      throw new Error(
        `${this.label}: ${method} ${path} answered ${res.status}: ${text.slice(0, 400)}`,
      );
    }
    return (text ? JSON.parse(text) : undefined) as T;
  }
}
