import { describe, expect, it } from 'vitest';
import { isPresent } from '../../src/lib/period';

describe('isPresent', () => {
  it('takes a period that ends in the word "now" for the present one', () => {
    expect(isPresent('January 2025 to now')).toBe(true);
  });

  it.each(['2019 to 2023', 'now and then until 2020', 'Known'])('does not take "%s"', (period) => {
    expect(isPresent(period)).toBe(false);
  });
});
