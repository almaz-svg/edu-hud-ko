import { describe, expect, it } from 'vitest';
import { formatRating } from './formatRating';

describe('formatRating', () => {
  it('formats finite values on a 5-point scale', () => {
    expect(formatRating(4.25)).toBe('4.3/5');
  });

  it('returns the empty fallback for nullish values', () => {
    expect(formatRating(null)).toBe('0/5');
  });

  it('returns a custom empty fallback when provided', () => {
    expect(formatRating(undefined, { empty: 'n/a' })).toBe('n/a');
  });
});
