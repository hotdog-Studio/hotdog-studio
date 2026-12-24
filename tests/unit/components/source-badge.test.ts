import { describe, expect, it } from 'vitest';
import SourceBadge from '../../../src/components/SourceBadge.astro';
import { renderHtml } from '../../support/render';

describe('SourceBadge', () => {
  it.each(['Open source', 'Private source', 'Public edition'])(
    'shows the label it is given: %s',
    async (label) => {
      const doc = await renderHtml(SourceBadge, { label });
      expect(doc.querySelector('.source-badge')?.textContent).toBe(label);
      expect(doc.body.textContent.trim()).toBe(label);
    },
  );
});
