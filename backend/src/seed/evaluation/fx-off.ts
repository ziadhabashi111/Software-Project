/**
 * FXF, the exchange rate failure test. Load it in front of the backend and
 * every call to FXRatesAPI fails like a network error; nothing else changes
 * and no key is involved:
 *
 *   NODE_OPTIONS="-r ./dist/seed/evaluation/fx-off.js" npm run start:prod
 *
 * A wrong key does not do this: the API answers without a valid one too.
 */
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  return new URL(url).hostname === 'api.fxratesapi.com'
    ? Promise.reject(new TypeError('fetch failed (evaluation FX test)'))
    : realFetch(input, init);
};
