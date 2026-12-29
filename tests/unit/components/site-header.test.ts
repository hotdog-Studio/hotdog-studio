import { describe, expect, it } from 'vitest';
import SiteHeader from '../../../src/components/SiteHeader.astro';
import { renderHtml } from '../../support/render';

const renderHeader = (pathname: string) =>
  renderHtml(SiteHeader, { name: 'Thomas Southcott', pathname });

describe('SiteHeader', () => {
  it('marks only the Side projects link as the current page inside a case study', async () => {
    const doc = await renderHeader('/side-projects/fixture-public');
    const current = [...doc.querySelectorAll('[aria-current="page"]')];
    expect(current.map((element) => [element.localName, element.textContent])).toEqual([
      ['a', 'Side projects'],
    ]);
  });

  it('marks nothing as current on the home page', async () => {
    const doc = await renderHeader('/');
    expect(doc.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('puts the skip link first, pointing at the main content', async () => {
    const doc = await renderHeader('/');
    const firstLink = doc.querySelector('a');
    expect(firstLink?.textContent).toBe('Skip to content');
    expect(firstLink?.getAttribute('href')).toBe('#main');
  });

  it('lists Products, Side projects, Photos and About in the Main navigation', async () => {
    const doc = await renderHeader('/');
    const links = [...doc.querySelectorAll('nav[aria-label="Main"] a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Products', '/products'],
      ['Side projects', '/side-projects'],
      ['Photos', '/photos'],
      ['About', '/about'],
    ]);
  });

  it('marks only Products as current on the index and on a product page', async () => {
    for (const pathname of ['/products', '/products/fixture-app']) {
      const doc = await renderHeader(pathname);
      const current = [...doc.querySelectorAll('[aria-current="page"]')];
      expect(current.map((element) => element.textContent)).toEqual(['Products']);
    }
  });

  it('marks only About as current on the About page', async () => {
    const doc = await renderHeader('/about');
    const current = [...doc.querySelectorAll('[aria-current="page"]')];
    expect(current.map((element) => element.textContent)).toEqual(['About']);
  });

  it('links home with the icon and the name it was given, and the icon adds no words', async () => {
    const doc = await renderHtml(SiteHeader, { name: 'Alex Example', pathname: '/' });
    const home = doc.querySelector('a[href="/"]');
    expect(home?.textContent?.trim()).toBe('Alex Example');
    const icon = home?.querySelector('img');
    // The build's own file, and so hashed: not /favicon.svg, and not a data: address.
    expect(icon?.getAttribute('src')).toMatch(/^\/src\/assets\/logo\.svg\b/);
    expect(icon?.getAttribute('alt')).toBe('');
    expect([icon?.getAttribute('width'), icon?.getAttribute('height')]).toEqual(['40', '40']);
  });

  // The wordmark stood in for the icon. With both, the header would name the studio twice.
  it('has no text wordmark beside the icon', async () => {
    const doc = await renderHeader('/');
    expect(doc.querySelector('header')?.textContent).not.toContain('hotdog');
  });
});
