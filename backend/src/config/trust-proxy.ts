/**
 * `TRUST_PROXY`: how many reverse proxies stand between the visitor and this
 * server, so `req.ip` (rate limits) is the visitor and not a proxy. `true`
 * means one (the host's own). When the frontend also forwards `/api` to us,
 * that is one more: with too low a number all visitors share one address, and
 * with too high a number a client can invent its own.
 */
export function proxyCount(value: string | undefined): number {
  if (value === 'true') return 1;
  return /^\d$/.test(value ?? '') ? Number(value) : 0;
}

/** `true`, `false` or a count from 0 to 9. */
export const TRUST_PROXY_PATTERN = /^(true|false|\d)$/;
