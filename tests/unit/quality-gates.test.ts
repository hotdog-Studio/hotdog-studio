import { describe, expect, it } from 'vitest';
import { QUALITY_GATES } from '../../src/lib/quality-gates';

describe('QUALITY_GATES', () => {
  it('lists the ten gates, in order', () => {
    expect(QUALITY_GATES.map(({ id, label }) => [id, label])).toEqual([
      ['unit', 'Unit and component tests'],
      ['e2e', 'Browser tests'],
      ['visual', 'Visual regression'],
      ['a11y', 'Accessibility'],
      ['smoke', 'Smoke test'],
      ['links', 'Links'],
      ['privacy', 'Photo privacy'],
      ['lighthouse', 'Lighthouse'],
      ['container', 'Container'],
      ['placeholders', 'Placeholders'],
    ]);
  });

  it.each(QUALITY_GATES)('describes $id in one sentence', ({ description }) => {
    expect(description).toMatch(/^[A-Z].*\.$/);
    // A full stop with no space after it is part of a word, as in WCAG 2.2.
    expect(description.slice(0, -1)).not.toMatch(/[.!?]\s/);
  });
});
