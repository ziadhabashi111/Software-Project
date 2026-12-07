'use client';

import { useCallback, useEffect, useState } from 'react';
import { readApiError, type ReadableError } from './api-error';

export type LoadState<T> =
  | { state: 'loading' }
  | { state: 'error'; error: ReadableError }
  | { state: 'ready'; data: T };

/**
 * Loads data in the browser and keeps loading, error and ready apart.
 * `key` re-runs the load when it changes; `reload` re-runs it on demand.
 * Temporary: these pages move to server fetches when the shell's server API helper lands.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<LoadState<T>>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setResult({ state: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setResult({ state: 'error', error: readApiError(error) });
        }
      });
    return () => {
      cancelled = true;
    };
    // `load` is recreated every render; `key` says when the request changes.
  }, [key, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => {
    setResult({ state: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  const set = useCallback(
    (data: T) => setResult({ state: 'ready', data }),
    [],
  );
  return { result, reload, set };
}
