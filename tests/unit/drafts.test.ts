import { describe, expect, it } from 'vitest';
import { isVisible } from '../../src/lib/drafts';

describe('isVisible', () => {
  it('hides drafts from builds but shows them in dev', () => {
    expect([isVisible(true, false), isVisible(true, true), isVisible(false, false)]).toEqual([
      false,
      true,
      true,
    ]);
  });
  it('shows published studies in dev as well', () => {
    expect(isVisible(false, true)).toBe(true);
  });
});
