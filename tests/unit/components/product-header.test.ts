import { describe, expect, it } from 'vitest';
import ProductHeader from '../../../src/components/ProductHeader.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const header = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  action: { label: 'Get the latest release', href: 'https://example.com/tide-tracker/latest' },
  repo: 'https://github.com/example/tide-tracker',
  links: [
    { label: 'Wiki', href: 'https://example.com/tide-tracker/wiki' },
    { label: 'Container image', href: 'https://example.com/tide-tracker/image' },
  ],
  stack: ['Go', 'Bats'],
};
const linksIn = (doc: Document) =>
  [...doc.querySelectorAll('header .actions a')].map((link) => [
    textOf(link),
    link.getAttribute('href'),
  ]);

describe('ProductHeader', () => {
  it('gives the kind, then the name as the one h1, then the tagline and the summary', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const parts = [...doc.querySelectorAll('header > :is(.kind, h1, .tagline, .summary)')];
    expect(parts.map((part) => [part.localName, textOf(part)])).toEqual([
      ['p', 'Command-line tool'],
      ['h1', 'Tide Tracker'],
      ['p', 'Tide tables in your terminal.'],
      ['p', 'A command-line tide table for the east coast.'],
    ]);
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
  });

  it('puts the main button first, then Repository, then the extra links in the order given', async () => {
    const doc = await renderHtml(ProductHeader, header);
    expect(linksIn(doc)).toEqual([
      ['Get the latest release', 'https://example.com/tide-tracker/latest'],
      ['Repository', 'https://github.com/example/tide-tracker'],
      ['Wiki', 'https://example.com/tide-tracker/wiki'],
      ['Container image', 'https://example.com/tide-tracker/image'],
    ]);
  });

  it('makes the action, and nothing else, a filled button', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const buttons = [...doc.querySelectorAll('header a.button')];
    expect(buttons.map((button) => [textOf(button), button.classList.contains('primary')])).toEqual(
      [['Get the latest release', true]],
    );
  });

  it('leaves the Repository link out when the product has no repo', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, repo: undefined });
    expect(linksIn(doc).map(([label]) => label)).toEqual([
      'Get the latest release',
      'Wiki',
      'Container image',
    ]);
  });

  it('shows only the button when there is no repo and no extra link', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, repo: undefined, links: undefined });
    expect([...doc.querySelectorAll('header a')].map((link) => textOf(link))).toEqual([
      'Get the latest release',
    ]);
  });

  // A side project's page may have no action: the repository is then what the button offers.
  it('makes "View the code" the button when there is a repo and no action, with no second link to it', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, action: undefined });
    expect(linksIn(doc)).toEqual([
      ['View the code', 'https://github.com/example/tide-tracker'],
      ['Wiki', 'https://example.com/tide-tracker/wiki'],
      ['Container image', 'https://example.com/tide-tracker/image'],
    ]);
    expect([...doc.querySelectorAll('header a.button')].map((a) => textOf(a))).toEqual([
      'View the code',
    ]);
  });

  it('shows the extra links and no button when there is no action and no repo', async () => {
    const doc = await renderHtml(ProductHeader, {
      ...header,
      action: undefined,
      repo: undefined,
    });
    expect(linksIn(doc).map(([label]) => label)).toEqual(['Wiki', 'Container image']);
    expect(doc.querySelectorAll('header a.button')).toHaveLength(0);
  });

  it.each([undefined, []])(
    'leaves no empty row when there is no action, no repo and links=%j',
    async (links) => {
      const bare = { ...header, action: undefined, repo: undefined, links };
      const doc = await renderHtml(ProductHeader, bare);
      expect(doc.querySelectorAll('header a')).toHaveLength(0);
      expect(doc.querySelector('header .actions')).toBeNull();
    },
  );

  it('badges the source with the label it is given', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, sourceLabel: 'Public source' });
    expect(textOf(doc.querySelector('header .source-badge'))).toBe('Public source');
  });

  it('lists the stack', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const stack = [...doc.querySelectorAll('header ul[aria-label="Stack"] li')];
    expect(stack.map((item) => item.textContent)).toEqual(['Go', 'Bats']);
  });

  it.each([
    ['https://github.com/example/tide-tracker', 'Open source'],
    [undefined, 'Private source'],
  ])('badges a product with repo=%s as %s', async (repo, label) => {
    const doc = await renderHtml(ProductHeader, { ...header, repo });
    expect(textOf(doc.querySelector('header .source-badge'))).toBe(label);
  });

  // The flex gap spaces the links on screen. The spaces keep them apart when CSS is off.
  it('keeps its links apart in plain text', async () => {
    const doc = await renderHtml(ProductHeader, header);
    expect(textOf(doc.querySelector('header .actions'))).toBe(
      'Get the latest release Repository Wiki Container image',
    );
  });
});
