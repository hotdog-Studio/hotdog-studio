import * as albumPage from '../pages/album';
import * as servedPage from '../pages/served';

const SITE = 'https://hotdog.studio';
// Every page of the fixture build but the 404 page. A page added to the site is added here.
const PAGES = [
  '/',
  '/about',
  '/photos',
  '/photos/album-newer',
  '/photos/album-older',
  '/products',
  '/products/fixture-app',
  '/products/fixture-private',
  '/quality',
  '/side-projects',
  '/side-projects/fixture-gadget',
  '/side-projects/fixture-live',
  '/side-projects/fixture-private',
  '/side-projects/fixture-public',
  '/side-projects/fixture-sanitized',
  '/side-projects/fixture-script',
  '/side-projects/fixture-tool',
];
// The pages that are write-ups. A side project's short page is not one.
const CASE_STUDIES = [
  '/side-projects/fixture-live',
  '/side-projects/fixture-private',
  '/side-projects/fixture-public',
  '/side-projects/fixture-sanitized',
];
// The path of an address on the site, which is where the test server has the same file.
const pathOf = (address: string): string => new URL(address).pathname;

describe('Search engines and link previews', () => {
  it('every page but the 404 page names its own address, with no trailing slash, as canonical and as og:url, and only a case study is an article', () => {
    for (const path of PAGES) {
      servedPage.canonicals(path).should('deep.equal', [`${SITE}${path}`]);
      servedPage.metas(path, 'og:url').should('deep.equal', [`${SITE}${path}`]);
      servedPage
        .metas(path, 'og:type')
        .should('deep.equal', [CASE_STUDIES.includes(path) ? 'article' : 'website']);
    }
    servedPage.canonicals('/404.html').should('deep.equal', []);
    servedPage.metas('/404.html', 'og:url').should('deep.equal', []);
  });

  it("a page with no picture of its own previews with the site's, which the server has, 1200 pixels wide", () => {
    for (const path of [
      '/',
      '/about',
      '/photos',
      '/products',
      '/quality',
      '/side-projects',
      '/side-projects/fixture-live',
      '/side-projects/fixture-script',
    ]) {
      servedPage.metas(path, 'og:image').should('deep.equal', [`${SITE}/og-default.png`]);
    }
    servedPage
      .metas('/', 'og:title')
      .should('deep.equal', ['Thomas Southcott · Fixture QA Engineer']);
    servedPage.contentType('/og-default.png').should('eq', 'image/png');
    servedPage.pngWidth('/og-default.png').should('eq', 1200);
  });

  // A page with a picture of its own: its alt text, the picture's path on the site, what the server
  // calls it, and its width. The wide lead is 1600 pixels across as it was taken and the tall one
  // 780.
  for (const [path, alt, address, type, width] of [
    [
      '/products/fixture-app',
      'Fixture: the wide lead screenshot',
      /^\/_astro\/wide\.[\w-]+\.png$/,
      'image/png',
      1200,
    ],
    [
      '/products/fixture-private',
      'Fixture: a tall screenshot that is the only one',
      /^\/_astro\/tall-only\.[\w-]+\.png$/,
      'image/png',
      780,
    ],
    [
      '/side-projects/fixture-public',
      'Fixture public study',
      /^\/_astro\/wide\.[\w-]+\.png$/,
      'image/png',
      1200,
    ],
    [
      '/side-projects/fixture-tool',
      'Fixture: a screenshot of the fixture tool',
      /^\/_astro\/tool-shot\.[\w-]+\.png$/,
      'image/png',
      1200,
    ],
  ] as const) {
    it(`${path} previews with a picture of its own: a PNG no wider than 1200 pixels and never enlarged`, () => {
      servedPage.metas(path, 'og:image:alt').should('deep.equal', [alt]);
      servedPage.metas(path, 'og:image').then(([image = '', ...more]) => {
        expect([
          more.length,
          image.startsWith(`${SITE}/`),
          address.test(pathOf(image)),
        ]).to.deep.equal([0, true, true]);
        servedPage.contentType(pathOf(image)).should('eq', type);
        servedPage.pngWidth(pathOf(image)).should('eq', width);
      });
    });
  }

  // The older album's cover is its second photo, and a thumbnail links to its photo's largest WebP.
  it("/photos/album-older previews with its cover's largest WebP", () => {
    servedPage
      .metas('/photos/album-older', 'og:image:alt')
      .should('deep.equal', ['Fixture: older photo two']);
    servedPage.metas('/photos/album-older', 'og:image').then(([image = '', ...more]) => {
      expect([more.length, image.startsWith(`${SITE}/`)]).to.deep.equal([0, true]);
      albumPage.servedThumbnailTargets('album-older').should((hrefs) => {
        expect(pathOf(image)).to.equal(hrefs[1]);
      });
      servedPage.contentType(pathOf(image)).should('eq', 'image/webp');
    });
  });

  it("/side-projects/fixture-public is described by its study's summary", () => {
    const summary =
      'A public fixture study with a repository link, status badges and a highlighted code sample.';
    const path = '/side-projects/fixture-public';
    servedPage.metas(path, 'description').should('deep.equal', [summary]);
    servedPage.metas(path, 'og:description').should('deep.equal', [summary]);
  });

  for (const path of [...PAGES, '/404.html']) {
    it(`${path} ends at </html> as the server sends it`, () => {
      servedPage.ending(path).should('match', /<\/html>$/);
    });
  }

  // The content policy the site is served with refuses all three.
  it('no page is sent with an inline script that runs, a style element or a style attribute, and each declares en-GB', () => {
    for (const path of [...PAGES, '/404.html']) {
      servedPage.inlineScripts(path).should('have.length', 0);
      servedPage.styleElements(path).should('have.length', 0);
      servedPage.styleAttributes(path).should('have.length', 0);
      servedPage.lang(path).should('eq', 'en-GB');
    }
  });

  it('the sitemap lists every page once, and neither the 404 page nor a draft, and robots.txt is served as text', () => {
    servedPage
      .sitemapAddresses('/sitemap-index.xml')
      .should('deep.equal', [`${SITE}/sitemap-0.xml`]);
    servedPage.sitemapAddresses('/sitemap-0.xml').should((addresses) => {
      expect([...addresses].sort()).to.deep.equal(PAGES.map((path) => `${SITE}${path}`).sort());
    });
    servedPage.contentType('/robots.txt').should('include', 'text/plain');
  });

  it('only the home page describes the person, in one block of JSON-LD', () => {
    servedPage.dataBlocks('/').should((blocks) => {
      expect(blocks.map((block) => JSON.parse(block) as unknown)).to.deep.equal([
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Thomas Southcott',
          url: 'https://hotdog.studio/',
          jobTitle: 'Fixture QA Engineer',
          sameAs: ['https://github.com/thomassouthcott', 'https://www.linkedin.com/in/fixture'],
        },
      ]);
    });
    for (const path of [...PAGES.slice(1), '/404.html']) {
      servedPage.dataBlocks(path).should('have.length', 0);
    }
  });
});
