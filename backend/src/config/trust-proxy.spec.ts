import { proxyCount } from './trust-proxy';

describe('proxyCount (TRUST_PROXY)', () => {
  it.each([
    [undefined, 0],
    ['', 0],
    ['false', 0],
    ['0', 0],
    ['true', 1],
    ['1', 1],
    ['2', 2],
    ['yes', 0],
    ['-1', 0],
  ])('reads %p as %i', (value, expected) => {
    expect(proxyCount(value)).toBe(expected);
  });
});
