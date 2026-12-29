import { describe, expect, it } from 'vitest';
import StackTags from '../../../src/components/StackTags.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

const stack = ['Hammer', 'Spring Boot'];

describe('StackTags', () => {
  it('lists each tool as an item of a list called "Stack"', async () => {
    const doc = await renderHtml(StackTags, { stack });
    const list = doc.querySelector('ul');
    expect(list?.getAttribute('role')).toBe('list');
    expect(list?.getAttribute('aria-label')).toBe('Stack');
    expect([...doc.querySelectorAll('ul > li')].map(textOf)).toEqual(stack);
  });

  // For a list whose place already says what it holds, such as a skill group's.
  it('gives the list no name where it is told to have none', async () => {
    const doc = await renderHtml(StackTags, { stack, label: null });
    expect(doc.querySelector('ul')?.hasAttribute('aria-label')).toBe(false);
  });
});
