import { describe, expect, it } from 'vitest';
import {
  absoluteUrl,
  canonicalUrl,
  defaultSocialImage,
  jsonLdText,
  pageTitle,
  personJsonLd,
} from '../../src/lib/seo';
import { socialImage } from '../../src/lib/social-image';
import { fakeShot, queryOf } from '../support/product-shots';

const owner = { name: 'Ada Lovelace', jobTitle: 'Analyst' };

describe('pageTitle', () => {
  it('puts the page before the name', () => {
    expect(pageTitle(owner, 'About')).toBe('About · Ada Lovelace');
  });

  it('gives the name and the job title to a page with no title of its own', () => {
    expect(pageTitle(owner)).toBe('Ada Lovelace · Analyst');
  });
});

describe('canonicalUrl', () => {
  it.each([
    ['https://hotdog.studio', '/about', 'https://hotdog.studio/about'],
    ['https://hotdog.studio', '/about/', 'https://hotdog.studio/about'],
    ['https://hotdog.studio/', '/about/', 'https://hotdog.studio/about'],
    ['https://hotdog.studio', '/photos/album-older/', 'https://hotdog.studio/photos/album-older'],
    ['https://hotdog.studio', '/', 'https://hotdog.studio/'],
    ['https://hotdog.studio/', '/', 'https://hotdog.studio/'],
  ])('joins the site %s and the path %s as %s', (site, pathname, address) => {
    expect(canonicalUrl(site, pathname)).toBe(address);
  });
});

describe('absoluteUrl', () => {
  it.each(['https://hotdog.studio', 'https://hotdog.studio/'])(
    'makes a path on the site %s a whole address, query and all',
    (site) => {
      expect(absoluteUrl(site, '/_image?w=1200&f=png')).toBe(
        'https://hotdog.studio/_image?w=1200&f=png',
      );
    },
  );

  it.each(['https://img.example/shot.png', 'https://img.example'])(
    'leaves the whole address %s as it is',
    (address) => {
      expect(absoluteUrl('https://hotdog.studio', address)).toBe(address);
    },
  );
});

describe('defaultSocialImage', () => {
  it("is the site's own picture, described by the name in it", () => {
    expect(defaultSocialImage('Ada Lovelace')).toEqual({
      src: '/og-default.png',
      alt: 'The hotdog.studio icon above the name Ada Lovelace',
    });
  });
});

describe('personJsonLd', () => {
  const links = {
    github: 'https://github.com/example',
    linkedin: 'https://www.linkedin.com/in/example',
    reelRaffle: 'https://raffle.example',
    openMacroBuilder: 'https://builder.example',
    aim: 'https://aim.example',
  };

  it("is schema.org's Person, with the address given and the three profiles in order, and no product", () => {
    expect(personJsonLd({ ...owner, links }, 'https://hotdog.studio/')).toStrictEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ada Lovelace',
      url: 'https://hotdog.studio/',
      jobTitle: 'Analyst',
      sameAs: [links.github, links.linkedin, links.reelRaffle],
    });
  });
});

describe('jsonLdText', () => {
  it('jsonLdText writes no "<", and still reads back as the value', () => {
    const value = {
      name: '</script><script>alert(1)</script>',
      note: '<!-- a comment',
      sameAs: ['https://github.com/example'],
    };
    expect([jsonLdText(value).includes('<'), JSON.parse(jsonLdText(value))]).toEqual([
      false,
      value,
    ]);
  });
});

describe('socialImage', () => {
  it('socialImage asks for a PNG 1200 pixels wide of a wider picture, keeps the alt text, and never enlarges a narrower one', async () => {
    const [wide, tall] = [
      await socialImage(fakeShot('wide', 1600, 1000), 'The dashboard.'),
      await socialImage(fakeShot('tall', 780, 1688), 'A phone.'),
    ];
    expect([
      wide.alt,
      queryOf(wide.src).get('f'),
      queryOf(wide.src).get('w'),
      queryOf(tall.src).get('w'),
    ]).toEqual(['The dashboard.', 'png', '1200', '780']);
  });
});
