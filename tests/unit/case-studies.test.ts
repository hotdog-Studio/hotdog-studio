import { describe, expect, it } from 'vitest';
import { caseStudyHref, sourceLabel } from '../../src/lib/case-studies';

describe('sourceLabel', () => {
  it.each([
    ['public', 'Public'],
    ['sanitized', 'Public edition'],
    ['private', 'Private'],
  ] as const)('labels %s as %s', (source, label) => {
    expect(sourceLabel(source)).toBe(label);
  });
});

describe('caseStudyHref', () => {
  it('links to the study under /side-projects', () => {
    expect(caseStudyHref('fixture-public')).toBe('/side-projects/fixture-public');
  });
});
