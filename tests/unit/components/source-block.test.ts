import { describe, expect, it } from 'vitest';
import SourceBlock from '../../../src/components/SourceBlock.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const repo = 'https://github.com/example/tide-tracker';
const privateNote = 'Client names and hostnames were replaced before publishing.';
const testsBadge = {
  label: 'tests',
  src: 'https://img.shields.io/badge/tests-passing-brightgreen',
  href: 'https://github.com/example/tide-tracker/actions',
  width: 90,
};
const coverageBadge = {
  label: 'coverage',
  src: 'https://img.shields.io/badge/coverage-92%25-green',
  href: 'https://example.com/tide-tracker/coverage',
  width: 130,
};

/** The rendered block: the section labelled Source, or null when there is none. */
async function renderSource(props: Record<string, unknown>): Promise<Element | null> {
  const doc = await renderHtml(SourceBlock, props);
  return doc.querySelector('section[aria-label="Source"]');
}

const linkWithText = (root: Element | null, text: string) =>
  [...(root?.querySelectorAll('a') ?? [])].find((link) => link.textContent === text);

/** Each badge as [alt, src, the href of the link round it]. */
const badgesIn = (root: Element | null) =>
  [...(root?.querySelectorAll('img') ?? [])].map((img) => [
    img.getAttribute('alt'),
    img.getAttribute('src'),
    img.closest('a')?.getAttribute('href'),
  ]);

describe('SourceBlock', () => {
  it('links a public study to its repository and shows its badge, with no callout', async () => {
    const source = await renderSource({ source: 'public', repo, badges: [testsBadge] });
    expect(linkWithText(source, 'View the repository')?.getAttribute('href')).toBe(repo);
    expect(source?.querySelector('img')?.getAttribute('alt')).toBe('tests');
    expect(source?.querySelector('.callout')).toBeNull();
  });

  it('shows each badge as an image linked to its own page, in the order given', async () => {
    const source = await renderSource({
      source: 'public',
      repo,
      badges: [testsBadge, coverageBadge],
    });
    expect(badgesIn(source)).toEqual([
      ['tests', testsBadge.src, testsBadge.href],
      ['coverage', coverageBadge.src, coverageBadge.href],
    ]);
  });

  // Another server draws it: the page must not wait for one, and must not move when it comes. The
  // picture is laid out at four fifths of its size, which the stylesheet draws it back up from.
  it('loads each badge lazily, into a place of its own width that is known before it comes', async () => {
    const source = await renderSource({
      source: 'public',
      repo,
      badges: [testsBadge, coverageBadge],
    });
    const places = [...(source?.querySelectorAll('img') ?? [])].map((img) => [
      img.getAttribute('loading'),
      img.getAttribute('width'),
      img.getAttribute('height'),
    ]);
    expect(places).toEqual([
      ['lazy', '72', '16'],
      ['lazy', '104', '16'],
    ]);
  });

  it('shows no badges when a study has none', async () => {
    const source = await renderSource({ source: 'public', repo });
    expect(source?.querySelectorAll('img')).toHaveLength(0);
    expect([...(source?.querySelectorAll('a') ?? [])].map((link) => link.textContent)).toEqual([
      'View the repository',
    ]);
  });

  it('explains a sanitized study is a public edition, with its note and repository link', async () => {
    const source = await renderSource({ source: 'sanitized', repo, privateNote });
    expect(source?.querySelector('.callout')?.textContent).toBe(
      'Public edition of a private framework',
    );
    expect(source?.querySelector('.callout strong')?.textContent).toBe(
      'Public edition of a private framework',
    );
    expect(source?.textContent).toContain(privateNote);
    expect(linkWithText(source, 'View the repository')?.getAttribute('href')).toBe(repo);
  });

  it('shows the badges of a sanitized study too', async () => {
    const source = await renderSource({
      source: 'sanitized',
      repo,
      privateNote,
      badges: [testsBadge],
    });
    expect(badgesIn(source)).toEqual([['tests', testsBadge.src, testsBadge.href]]);
  });

  it('says the source of a private study is private, and nothing else', async () => {
    const source = await renderSource({ source: 'private' });
    expect(source?.querySelector('.callout')?.textContent).toBe(
      'Source is private. Happy to walk through it in interview.',
    );
    expect(source?.textContent.trim()).toBe(
      'Source is private. Happy to walk through it in interview.',
    );
  });

  it('links nothing at all for a private study, even when given a repo and badges', async () => {
    const doc = await renderHtml(SourceBlock, { source: 'private', repo, badges: [testsBadge] });
    expect(doc.querySelector('section[aria-label="Source"]')).not.toBeNull();
    expect(doc.querySelectorAll('a').length).toBe(0);
    expect(doc.querySelectorAll('img').length).toBe(0);
  });

  it('names the licence of an open-source product, ahead of its repository link', async () => {
    const source = await renderSource({
      source: 'public',
      repo,
      licence: 'GPL-3.0',
      badges: [testsBadge],
    });
    expect(source?.querySelector('.licence')?.textContent).toBe(
      'Open source under the GPL-3.0 licence.',
    );
    expect(source?.textContent.replace(/\s+/g, ' ').trim()).toMatch(
      /^Open source under the GPL-3\.0 licence\. View the repository/,
    );
    expect(badgesIn(source)).toEqual([['tests', testsBadge.src, testsBadge.href]]);
  });

  it('says nothing about a licence when it is given none', async () => {
    const source = await renderSource({ source: 'public', repo });
    expect(source?.querySelector('.licence')).toBeNull();
    expect(source?.textContent).not.toContain('licence');
  });

  it('keeps a private source to its one sentence, even when given a licence', async () => {
    const source = await renderSource({ source: 'private', licence: 'MIT' });
    expect(source?.textContent.trim()).toBe(
      'Source is private. Happy to walk through it in interview.',
    );
  });
});
