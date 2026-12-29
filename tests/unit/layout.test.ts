import { describe, expect, it } from 'vitest';
import BaseLayout from '../../src/layouts/BaseLayout.astro';
import site from '../../src/site.config';
import { renderPage } from '../support/render';

const SITE = 'https://hotdog.studio';
const DESCRIPTION = 'What the page is about, in a sentence.';

// A page called About at /about, unless a test says otherwise.
const page = (props: Record<string, unknown> = {}, path = '/about') =>
  renderPage(BaseLayout, {
    props: { title: 'About', description: DESCRIPTION, ...props },
    path,
    body: '<p id="slotted">The page.</p>',
  });

const values = (doc: Document, selector: string, attribute: string) =>
  [...doc.querySelectorAll(selector)].map((element) => element.getAttribute(attribute));
/** The content of every meta whose property is `og:${key}`. */
const og = (doc: Document, key: string) => values(doc, `meta[property="og:${key}"]`, 'content');
/** The content of every meta with this name. */
const named = (doc: Document, name: string) => values(doc, `meta[name="${name}"]`, 'content');
/** The href of every canonical link. */
const canonicals = (doc: Document) => values(doc, 'link[rel="canonical"]', 'href');

describe('BaseLayout', () => {
  it('titles a page with its own title and the name, and describes it once', async () => {
    const doc = await page();
    expect([...doc.querySelectorAll('title')].map((title) => title.textContent)).toEqual([
      `About · ${site.name}`,
    ]);
    expect(named(doc, 'description')).toEqual([DESCRIPTION]);
  });

  it('is in British English', async () => {
    const doc = await page();
    expect(doc.documentElement.getAttribute('lang')).toBe('en-GB');
  });

  it('puts the page in the one main landmark, which the skip link can focus', async () => {
    const doc = await page();
    const mains = [...doc.querySelectorAll('main')];
    expect(mains.map((main) => [main.id, main.getAttribute('tabindex')])).toEqual([['main', '-1']]);
    expect(doc.querySelectorAll('main > #slotted')).toHaveLength(1);
  });

  it('titles the home page with the name and the job title, in the tab and in a preview', async () => {
    const doc = await renderPage(BaseLayout, { props: { description: DESCRIPTION }, path: '/' });
    expect([doc.querySelector('title')?.textContent, og(doc, 'title')]).toEqual([
      `${site.name} · ${site.jobTitle}`,
      [`${site.name} · ${site.jobTitle}`],
    ]);
  });

  it.each([
    ['/about', `${SITE}/about`],
    ['/about/', `${SITE}/about`],
    ['/', `${SITE}/`],
  ])(
    'gives the page at %s the address %s, as its canonical link and as og:url',
    async (path, address) => {
      const doc = await page({}, path);
      expect([canonicals(doc), og(doc, 'url')]).toEqual([[address], [address]]);
    },
  );

  it("carries each social tag once, with the site's own picture when the page names none", async () => {
    const doc = await page();
    expect(
      ['title', 'description', 'site_name', 'locale', 'type'].map((key) => og(doc, key)),
    ).toEqual([[`About · ${site.name}`], [DESCRIPTION], [site.name], ['en_GB'], ['website']]);
    expect([og(doc, 'image'), og(doc, 'image:alt')]).toEqual([
      [`${SITE}/og-default.png`],
      [`The hotdog.studio icon above the name ${site.name}`],
    ]);
    expect(named(doc, 'twitter:card')).toEqual(['summary_large_image']);
  });

  it("shows the page's picture with a whole address and its alt text, and calls the page an article when it is told to", async () => {
    const doc = await page({
      type: 'article',
      image: { src: '/_astro/shot.abc123.png', alt: 'The dashboard.' },
    });
    expect([og(doc, 'type'), og(doc, 'image'), og(doc, 'image:alt')]).toEqual([
      ['article'],
      [`${SITE}/_astro/shot.abc123.png`],
      ['The dashboard.'],
    ]);
  });

  it('carries no script unless it is given structured data, and then one block of JSON-LD in the head, which a value cannot close', async () => {
    const data = { '@type': 'Person', name: '</script><script>alert(1)</script>' };
    const [plain, doc] = [await page(), await page({ jsonLd: data })];
    expect([
      plain.querySelectorAll('script').length,
      doc.querySelectorAll('script').length,
    ]).toEqual([0, 1]);
    expect(
      JSON.parse(doc.querySelector('head script[type="application/ld+json"]')?.textContent ?? ''),
    ).toEqual(data);
  });

  it('ends every page with the bar, after the footer, its slot empty', async () => {
    const doc = await page();
    const last = doc.querySelector('body')?.lastElementChild;
    expect([
      last?.hasAttribute('data-slot-bar'),
      last?.previousElementSibling?.tagName,
      last?.hasAttribute('data-plugged'),
      doc.querySelectorAll('[data-slot-cart]').length,
    ]).toEqual([true, 'FOOTER', false, 0]);
  });

  it('has what a page with a cartridge of its own holds wait for that cartridge, and no other page', async () => {
    const own = await renderPage(BaseLayout, {
      props: { title: 'About', description: DESCRIPTION },
      slots: { cartridge: '<div>Tide Tracker</div>' },
    });
    const waits = [own, await page()].map((doc) =>
      doc.querySelector('main')?.hasAttribute('data-comes-in'),
    );
    expect(waits).toEqual([true, false]);
  });

  it('puts in the slot the cartridge that a page gives it', async () => {
    const doc = await renderPage(BaseLayout, {
      props: { title: 'About', description: DESCRIPTION },
      body: '<p id="slotted">The page.</p>',
      slots: { cartridge: '<div id="own-cartridge">Tide Tracker</div>' },
    });
    const bar = doc.querySelector('[data-slot-bar]');
    expect(bar?.hasAttribute('data-plugged')).toBe(true);
    expect(bar?.querySelectorAll('[data-slot-cart] #own-cartridge')).toHaveLength(1);
    expect(doc.querySelectorAll('#own-cartridge')).toHaveLength(1);
  });

  it('asks search engines to leave a page out only when told to, and gives such a page no address of its own', async () => {
    const [kept, left] = [await page(), await page({ noindex: true }, '/404')];
    expect([
      named(kept, 'robots'),
      named(left, 'robots'),
      canonicals(left),
      og(left, 'url'),
    ]).toEqual([[], ['noindex'], [], []]);
    // The rest of its preview stays.
    expect([og(left, 'title'), og(left, 'image')]).toEqual([
      [`About · ${site.name}`],
      [`${SITE}/og-default.png`],
    ]);
  });
});
