import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import {
  aboutSchema,
  caseStudySchema,
  sideProjectSchema,
  productSchema,
  SOURCES,
} from '../../src/lib/content-schemas';

const schema = caseStudySchema(z.string());
const REPO = 'https://github.com/thomassouthcott/import-photos';
const base = { title: 'T', summary: 'S', stack: ['Playwright'] };
const issuePaths = (input: object) =>
  schema.safeParse({ ...base, ...input }).error?.issues.map((i) => i.path.join('.')) ?? [];

/** The one issue a strict schema raises for a key it does not know, named in `keys` and the message. */
const unknownKeyIssue = (key: string) =>
  expect.objectContaining({
    code: 'unrecognized_keys',
    keys: [key],
    message: expect.stringContaining(key),
  });

describe('SOURCES', () => {
  it('lists the three source kinds', () => {
    expect(SOURCES).toEqual(['public', 'sanitized', 'private']);
  });
});

describe('caseStudySchema: source, repo and privateNote', () => {
  it.each([
    ['public', REPO, undefined, true],
    ['public', undefined, undefined, false],
    ['public', REPO, 'note', false],
    ['public', undefined, 'note', false],
    ['sanitized', REPO, 'note', true],
    ['sanitized', undefined, 'note', false],
    ['sanitized', REPO, undefined, false],
    ['sanitized', undefined, undefined, false],
    ['private', undefined, undefined, true],
    ['private', REPO, undefined, false],
    ['private', undefined, 'note', false],
    ['private', REPO, 'note', false],
  ])('%s with repo=%s and privateNote=%s is valid: %s', (source, repo, privateNote, valid) => {
    expect(schema.safeParse({ ...base, source, repo, privateNote }).success).toBe(valid);
  });
  it('names the repo field when a private study has one', () => {
    expect(issuePaths({ source: 'private', repo: REPO })).toEqual(['repo']);
  });
  it.each([
    ['public', undefined, undefined, 'repo'],
    ['sanitized', undefined, 'note', 'repo'],
    ['sanitized', REPO, undefined, 'privateNote'],
    ['public', REPO, 'note', 'privateNote'],
    ['private', undefined, 'note', 'privateNote'],
  ])(
    '%s with repo=%s and privateNote=%s names the %s field',
    (source, repo, privateNote, field) => {
      expect(issuePaths({ source, repo, privateNote })).toEqual([field]);
    },
  );
  it('names the privateNote field when a sanitized study has an empty one', () => {
    expect(issuePaths({ source: 'sanitized', repo: REPO, privateNote: '' })).toEqual([
      'privateNote',
    ]);
  });
  it('rejects a source outside the three kinds', () => {
    expect(issuePaths({ source: 'secret' })).toEqual(['source']);
  });
  it.each([
    'javascript:alert(1)',
    'mailto:me@example.com',
    'github.com/thomassouthcott/import-photos',
  ])('rejects the non-web repo %s', (repo) =>
    expect(issuePaths({ source: 'public', repo })).toEqual(['repo']),
  );
  it('rejects a non-web liveUrl', () => {
    expect(issuePaths({ source: 'private', liveUrl: 'javascript:alert(1)' })).toEqual(['liveUrl']);
  });
});

describe('caseStudySchema: other fields', () => {
  it('accepts a 160-character summary and rejects 161', () => {
    expect(issuePaths({ source: 'private', summary: 'x'.repeat(160) })).toEqual([]);
    expect(issuePaths({ source: 'private', summary: 'x'.repeat(161) })).toEqual(['summary']);
  });
  it('requires at least one stack entry', () => {
    expect(issuePaths({ source: 'private', stack: [] })).toEqual(['stack']);
  });
  it('defaults draft to false', () => {
    expect(schema.parse({ ...base, source: 'private' })).toMatchObject({ draft: false });
  });
  it('requires a title and a summary', () => {
    const result = schema.safeParse({ source: 'private', stack: ['Playwright'] });
    expect(result.error?.issues.map((i) => i.path.join('.')).sort()).toEqual(['summary', 'title']);
  });
  it('rejects a non-integer order', () => {
    expect(issuePaths({ source: 'private', order: 1.5 })).toEqual(['order']);
  });
  it.each(['title', 'summary', 'role', 'period'])('rejects an empty %s', (field) => {
    expect(issuePaths({ source: 'private', [field]: '' })).toEqual([field]);
  });
  it('rejects an empty stack entry', () => {
    expect(issuePaths({ source: 'private', stack: [''] })).toEqual(['stack.0']);
  });
  it('validates the cover with the schema it is given', () => {
    expect(issuePaths({ source: 'private', cover: 'cover.jpg' })).toEqual([]);
    expect(issuePaths({ source: 'private', cover: 42 })).toEqual(['cover']);
  });
  it('keeps every optional field it accepts', () => {
    const full = {
      ...base,
      source: 'sanitized',
      repo: REPO,
      privateNote: 'Names and endpoints were replaced.',
      liveUrl: 'https://example.com',
      role: 'QA engineer',
      period: '2021–2023',
      order: 4,
      badges: [
        {
          label: 'tests',
          src: 'https://img.shields.io/badge/tests-passing-green',
          href: REPO,
          width: 90,
        },
      ],
      cover: 'cover.jpg',
      draft: false,
    };
    expect(schema.parse(full)).toEqual(full);
  });
});

describe('caseStudySchema: unknown keys', () => {
  it('rejects a misspelt key instead of dropping it, and names the key', () => {
    const result = schema.safeParse({ ...base, source: 'private', liveURL: 'https://x.example' });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('liveURL')]);
  });
  it('rejects Draft: true, which would otherwise publish the study', () => {
    const result = schema.safeParse({ ...base, source: 'private', Draft: true });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('Draft')]);
  });
  it.each([
    ['featured', true],
    ['featuredOrder', 1],
  ])('rejects %s, which a case study no longer has, and names the key', (key, value) => {
    const result = schema.safeParse({ ...base, source: 'private', [key]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue(key)]);
  });
  it.each([
    ['featured', true],
    ['featuredOrder', 1],
  ])('rejects %s in a draft too, and names the key', (key, value) => {
    const result = schema.safeParse({ ...base, source: 'private', draft: true, [key]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue(key)]);
  });
});

describe('caseStudySchema: badges', () => {
  const badge = (src: string) => ({
    source: 'public',
    repo: REPO,
    badges: [{ label: 'tests', src, href: REPO, width: 90 }],
  });
  it.each([
    'https://img.shields.io/badge/tests-passing-green',
    'https://github.com/o/r/actions/workflows/ci.yml/badge.svg',
  ])('accepts %s', (src) => expect(issuePaths(badge(src))).toEqual([]));
  it.each([
    'https://img.shields.io.evil.example/badge.svg',
    'http://img.shields.io/badge/x',
    'https://raw.githubusercontent.com/o/r/main/badge.svg',
  ])('rejects %s', (src) => expect(issuePaths(badge(src))).toEqual(['badges.0.src']));
  it('rejects badges on a private study', () => {
    expect(
      issuePaths({
        source: 'private',
        badges: [{ label: 'x', src: 'https://img.shields.io/x', href: REPO, width: 90 }],
      }),
    ).toEqual(['badges']);
  });
  it('rejects even an empty badges list on a private study', () => {
    expect(issuePaths({ source: 'private', badges: [] })).toEqual(['badges']);
  });
  it('accepts badges on a sanitized study', () => {
    expect(
      issuePaths({
        source: 'sanitized',
        repo: REPO,
        privateNote: 'note',
        badges: [{ label: 'x', src: 'https://img.shields.io/x', href: REPO, width: 90 }],
      }),
    ).toEqual([]);
  });
  it.each([
    'https://img.shields.io@evil.example/badge.svg',
    'https://evil.example/img.shields.io/badge.svg',
    'https://evilgithub.com/badge.svg',
  ])('rejects the lookalike host in %s', (src) =>
    expect(issuePaths(badge(src))).toEqual(['badges.0.src']),
  );
  it.each(['not a url', 'https://', '', 'javascript:alert(1)', 'mailto:me@example.com'])(
    'reports the malformed or non-web badge src %j once, without throwing',
    (src) => {
      expect(() => issuePaths(badge(src))).not.toThrow();
      expect(issuePaths(badge(src))).toEqual(['badges.0.src']);
    },
  );
  it('reports a malformed badge src once when parsed asynchronously, as Astro does', async () => {
    const result = await schema.safeParseAsync({ ...base, ...badge('not a url') });
    expect(result.error?.issues.map((i) => i.path.join('.'))).toEqual(['badges.0.src']);
  });
  it('still reports the study-level rules next to a malformed badge src', () => {
    const malformed = { label: 'tests', src: 'not a url', href: REPO, width: 90 };
    expect(issuePaths({ source: 'public', badges: [malformed] }).sort()).toEqual([
      'badges.0.src',
      'repo',
    ]);
  });
  it('names the badge that is wrong', () => {
    const good = { label: 'tests', src: 'https://img.shields.io/x', href: REPO, width: 90 };
    const bad = { label: 'tests', src: 'https://evil.example/x.svg', href: REPO, width: 90 };
    expect(issuePaths({ source: 'public', repo: REPO, badges: [good, bad] })).toEqual([
      'badges.1.src',
    ]);
  });
  it('rejects an empty badge label', () => {
    const badges = [{ label: '', src: 'https://img.shields.io/x', href: REPO, width: 90 }];
    expect(issuePaths({ source: 'public', repo: REPO, badges })).toEqual(['badges.0.label']);
  });
  // The place the page holds for the picture before it comes, so a badge cannot go without one.
  const ofWidth = (width: unknown) => ({
    source: 'public',
    repo: REPO,
    badges: [{ label: 'tests', src: 'https://img.shields.io/x', href: REPO, width }],
  });
  it.each([1, 108, 250])('accepts a badge %d pixels wide', (width) =>
    expect(issuePaths(ofWidth(width))).toEqual([]),
  );
  it.each([undefined, 0, -20, 90.5, 251, '90'])('rejects a badge width of %j', (width) => {
    const result = schema.safeParse({ ...base, ...ofWidth(width) });
    expect(result.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([
      ['badges.0.width', "A badge needs its picture's width: whole pixels, from 1 to 250"],
    ]);
  });

  it('rejects a non-web badge href', () => {
    const src = 'https://img.shields.io/x';
    expect(
      issuePaths({
        source: 'public',
        repo: REPO,
        badges: [{ label: 'tests', src, href: 'javascript:alert(1)', width: 90 }],
      }),
    ).toEqual(['badges.0.href']);
  });
});

describe('aboutSchema', () => {
  const about = aboutSchema(z.string());
  // Not the fixtures' values, so a schema that hard-codes them can't pass.
  const role = { employer: 'Harbour Authority', title: 'Tester', period: '2019 to 2021' };
  const group = { group: 'Tools', items: ['Hammer'] };
  const aboutPaths = (input: object) =>
    about.safeParse(input).error?.issues.map((i) => i.path.join('.')) ?? [];
  const without = (record: object, key: string) =>
    Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

  it('accepts empty frontmatter, as an empty history, no skills and no qualifications', () => {
    expect(about.parse({})).toEqual({ history: [], skills: [], qualifications: [] });
  });
  it('accepts a headshot that satisfies the schema it is given', () => {
    expect(about.parse({ headshot: 'me.jpg' })).toEqual({
      headshot: 'me.jpg',
      history: [],
      skills: [],
      qualifications: [],
    });
  });
  it('rejects a headshot that does not', () => {
    expect(aboutPaths({ headshot: 42 })).toEqual(['headshot']);
  });
  it('rejects a misspelt headShot key instead of dropping it, and names the key', () => {
    const result = about.safeParse({ headShot: 'me.jpg' });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('headShot')]);
  });

  it('keeps the roles in order: one with every key, one with only the required three', () => {
    const full = { ...role, summary: 'Testing the tide tables.', points: ['One.', 'Two.'] };
    expect(about.parse({ history: [full, role] }).history).toEqual([full, role]);
  });
  it.each(['employer', 'title', 'period'])('requires a role to have its %s', (key) => {
    expect(aboutPaths({ history: [role, without(role, key)] })).toEqual([`history.1.${key}`]);
  });
  it.each(['employer', 'title', 'period', 'summary'])('rejects an empty %s in a role', (key) => {
    expect(aboutPaths({ history: [{ ...role, [key]: '' }] })).toEqual([`history.0.${key}`]);
  });
  it('accepts an empty list of points, and rejects an empty point by its place', () => {
    expect(aboutPaths({ history: [{ ...role, points: [] }] })).toEqual([]);
    expect(aboutPaths({ history: [{ ...role, points: ['Fine.', ''] }] })).toEqual([
      'history.0.points.1',
    ]);
  });
  it('rejects a misspelt key in a role, such as Title, and names it', () => {
    const result = about.safeParse({ history: [{ ...role, Title: 'Tester' }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('Title')]);
  });

  it('keeps the skill groups and their items in order', () => {
    const groups = [{ group: 'Woods', items: ['Oak', 'Ash'] }, group];
    expect(about.parse({ skills: groups }).skills).toEqual(groups);
  });
  it('requires a group to have a name and at least one item', () => {
    expect(aboutPaths({ skills: [without(group, 'group')] })).toEqual(['skills.0.group']);
    expect(aboutPaths({ skills: [without(group, 'items')] })).toEqual(['skills.0.items']);
    expect(aboutPaths({ skills: [{ ...group, items: [] }] })).toEqual(['skills.0.items']);
  });
  it('rejects an empty group name and an empty item', () => {
    expect(aboutPaths({ skills: [{ ...group, group: '' }] })).toEqual(['skills.0.group']);
    expect(aboutPaths({ skills: [{ ...group, items: ['Hammer', ''] }] })).toEqual([
      'skills.0.items.1',
    ]);
  });
  it('rejects a key it does not know in a group, and names it', () => {
    const result = about.safeParse({ skills: [{ ...group, level: 'expert' }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('level')]);
  });
  const degree = { title: 'BSc Tides', issuer: 'Harbour College', period: '2011 to 2014' };

  it('keeps the qualifications in order', () => {
    const certificate = { title: 'Buoy handling', issuer: 'Lighthouse Board', period: '2019' };
    expect(about.parse({ qualifications: [degree, certificate] }).qualifications).toEqual([
      degree,
      certificate,
    ]);
  });
  it.each(['title', 'issuer', 'period'])(
    'requires a qualification to have its %s, and not empty',
    (key) => {
      expect(aboutPaths({ qualifications: [degree, without(degree, key)] })).toEqual([
        `qualifications.1.${key}`,
      ]);
      expect(aboutPaths({ qualifications: [{ ...degree, [key]: '' }] })).toEqual([
        `qualifications.0.${key}`,
      ]);
    },
  );
  it('rejects a key it does not know in a qualification, and names it', () => {
    const result = about.safeParse({ qualifications: [{ ...degree, grade: 'First' }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('grade')]);
  });

  it('rejects a history, skills or qualifications that is not a list', () => {
    expect(aboutPaths({ qualifications: { title: 'BSc Tides' } })).toEqual(['qualifications']);
    expect(aboutPaths({ history: 'Harbour Authority' })).toEqual(['history']);
    expect(aboutPaths({ skills: { group: 'Tools' } })).toEqual(['skills']);
  });
});

const product = productSchema(z.string());
// Not the fixtures' values, so a schema that hard-codes them can't pass.
const validProduct = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  action: { label: 'Get it', href: 'https://example.com/tide-tracker' },
  stack: ['Go'],
  screenshots: [{ src: './tide-tracker/main.png', alt: 'The tide table for Whitby.' }],
  order: 1,
};
const productIssues = (input: object) =>
  product.safeParse({ ...validProduct, ...input }).error?.issues ?? [];
const productPaths = (input: object) => productIssues(input).map((i) => i.path.join('.'));
const withoutKey = (key: string) =>
  Object.fromEntries(Object.entries(validProduct).filter(([name]) => name !== key));
const OPEN = { repo: REPO, licence: 'MIT' };
const releaseBadge = {
  label: 'release',
  src: 'https://img.shields.io/badge/release-v1-blue',
  href: REPO,
  width: 90,
};

describe('productSchema: required keys', () => {
  it('accepts a product with only the required keys, and defaults draft to false', () => {
    const parsed = product.parse(validProduct);
    expect(parsed.draft).toBe(false);
    expect([parsed.repo, parsed.licence, parsed.links, parsed.badges]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
  it.each(['name', 'tagline', 'summary', 'kind', 'action', 'stack', 'screenshots', 'order'])(
    'requires %s',
    (key) => {
      const issues = product.safeParse(withoutKey(key)).error?.issues ?? [];
      expect(issues.map((i) => i.path.join('.'))).toEqual([key]);
    },
  );
  it.each([
    ['tagline', 80],
    ['summary', 160],
    ['kind', 40],
  ] as const)('%s takes %i characters and not one more', (key, max) => {
    expect(productPaths({ [key]: 'x'.repeat(max) })).toEqual([]);
    expect(productPaths({ [key]: 'x'.repeat(max + 1) })).toEqual([key]);
  });
  it.each(['name', 'tagline', 'summary', 'kind'])('rejects an empty %s', (key) => {
    expect(productPaths({ [key]: '' })).toEqual([key]);
  });
  it('requires at least one stack entry and one screenshot, and no empty stack entry', () => {
    expect(productPaths({ stack: [] })).toEqual(['stack']);
    expect(productPaths({ stack: [''] })).toEqual(['stack.0']);
    expect(productPaths({ screenshots: [] })).toEqual(['screenshots']);
  });
  it('requires order to be a whole number', () => {
    expect(productPaths({ order: 1.5 })).toEqual(['order']);
    expect(productPaths({ order: '2' })).toEqual(['order']);
  });
});

describe('productSchema: repo, licence and badges', () => {
  it.each([
    [undefined, undefined, true],
    [REPO, 'MIT', true],
    [REPO, undefined, false],
    [undefined, 'MIT', false],
  ])('repo=%s with licence=%s is valid: %s', (repo, licence, valid) => {
    expect(product.safeParse({ ...validProduct, repo, licence }).success).toBe(valid);
  });
  it('reports a missing licence, and one with no repo, on the licence key, and says why', () => {
    expect(productIssues({ repo: REPO }).map((i) => [i.path.join('.'), i.message])).toEqual([
      ['licence', 'licence is required when the product has a repo'],
    ]);
    expect(productIssues({ licence: 'MIT' }).map((i) => [i.path.join('.'), i.message])).toEqual([
      ['licence', 'licence is only allowed when the product has a repo'],
    ]);
  });
  it('rejects an empty licence', () => {
    expect(productPaths({ repo: REPO, licence: '' })).toEqual(['licence']);
  });
  it('rejects the American spelling instead of dropping it, and names the key', () => {
    expect(productIssues({ repo: REPO, license: 'MIT' })).toContainEqual(
      unknownKeyIssue('license'),
    );
  });
  it.each(['javascript:alert(1)', 'mailto:me@example.com', 'github.com/example/tide-tracker'])(
    'rejects the non-web repo %s',
    (repo) => expect(productPaths({ repo, licence: 'MIT' })).toEqual(['repo']),
  );
  it('allows badges only with a repo, and reports them on the badges key', () => {
    expect(productPaths({ ...OPEN, badges: [releaseBadge] })).toEqual([]);
    expect(productPaths({ badges: [releaseBadge] })).toEqual(['badges']);
    expect(productPaths({ badges: [] })).toEqual(['badges']);
    expect(productIssues({ badges: [] }).map((i) => i.message)).toEqual([
      'badges are only allowed when the product has a repo',
    ]);
  });
  it('holds a badge to the badge hosts, and names the badge that is wrong', () => {
    const elsewhere = { ...releaseBadge, src: 'https://example.com/badge.svg' };
    expect(productPaths({ ...OPEN, badges: [releaseBadge, elsewhere] })).toEqual(['badges.1.src']);
  });
});

describe('productSchema: action and links', () => {
  it('requires a label and a web link for the action', () => {
    expect(productPaths({ action: { label: 'Get it' } })).toEqual(['action.href']);
    expect(productPaths({ action: { label: '', href: 'https://example.com' } })).toEqual([
      'action.label',
    ]);
    expect(productPaths({ action: { label: 'Get it', href: 'javascript:alert(1)' } })).toEqual([
      'action.href',
    ]);
  });
  it('rejects a key it does not know inside a link', () => {
    const action = { label: 'Get it', href: 'https://example.com', title: 'x' };
    expect(productIssues({ action })).toEqual([
      expect.objectContaining({ code: 'unrecognized_keys', keys: ['title'], path: ['action'] }),
    ]);
  });
  it('accepts extra links, an empty list included, and names the link that is wrong', () => {
    const wiki = { label: 'Wiki', href: 'https://example.com/wiki' };
    expect(productPaths({ links: [wiki] })).toEqual([]);
    expect(productPaths({ links: [] })).toEqual([]);
    expect(productPaths({ links: [wiki, { label: 'Docs', href: 'docs.example.com' }] })).toEqual([
      'links.1.href',
    ]);
  });
});

describe('productSchema: screenshots', () => {
  it('requires alt text, and lets a caption be left out but not left empty', () => {
    expect(productPaths({ screenshots: [{ src: './a.png' }] })).toEqual(['screenshots.0.alt']);
    expect(productPaths({ screenshots: [{ src: './a.png', alt: '' }] })).toEqual([
      'screenshots.0.alt',
    ]);
    expect(productPaths({ screenshots: [{ src: './a.png', alt: 'A.', caption: 'One.' }] })).toEqual(
      [],
    );
    expect(productPaths({ screenshots: [{ src: './a.png', alt: 'A.', caption: '' }] })).toEqual([
      'screenshots.0.caption',
    ]);
  });
  it('validates each src with the schema it is given', () => {
    const issues = productSchema(z.number()).safeParse(validProduct).error?.issues ?? [];
    expect(issues.map((i) => i.path.join('.'))).toEqual(['screenshots.0.src']);
  });
  it('rejects a misspelt key in a screenshot, such as Alt, and names it', () => {
    expect(productIssues({ screenshots: [{ src: './a.png', Alt: 'A.' }] })).toContainEqual(
      expect.objectContaining({
        code: 'unrecognized_keys',
        keys: ['Alt'],
        path: ['screenshots', 0],
      }),
    );
  });
});

describe('productSchema: unknown keys', () => {
  it('rejects Draft: true, which would otherwise publish the product', () => {
    expect(productIssues({ Draft: true })).toEqual([unknownKeyIssue('Draft')]);
  });
});

const sideProject = sideProjectSchema(z.string());
// Only what a side project must have: a product must have a button and a screenshot as well.
const validSideProject = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  stack: ['Go'],
  order: 1,
};
const sideIssues = (input: object) =>
  sideProject.safeParse({ ...validSideProject, ...input }).error?.issues ?? [];
const sidePaths = (input: object) => sideIssues(input).map((i) => i.path.join('.'));
const sideMessages = (input: object) => sideIssues(input).map((i) => [i.path.join('.'), i.message]);
const shot = { src: './tide-tracker/main.png', alt: 'The tide table for Whitby.' };

describe('sideProjectSchema: what it shares with a product', () => {
  it('accepts a side project with no repo, no screenshot and no action, and defaults draft to false', () => {
    const parsed = sideProject.parse(validSideProject);
    expect(parsed).toEqual({ ...validSideProject, draft: false });
  });
  it.each(['name', 'tagline', 'summary', 'kind', 'stack', 'order'])('requires %s', (key) => {
    const input = Object.fromEntries(
      Object.entries(validSideProject).filter(([name]) => name !== key),
    );
    const issues = sideProject.safeParse(input).error?.issues ?? [];
    expect(issues.map((i) => i.path.join('.'))).toEqual([key]);
  });
  it.each([
    ['tagline', 80],
    ['summary', 160],
    ['kind', 40],
  ] as const)('%s takes %i characters and not one more', (key, max) => {
    expect(sidePaths({ [key]: 'x'.repeat(max) })).toEqual([]);
    expect(sidePaths({ [key]: 'x'.repeat(max + 1) })).toEqual([key]);
  });
  it('requires at least one stack entry, and order to be a whole number', () => {
    expect(sidePaths({ stack: [] })).toEqual(['stack']);
    expect(sidePaths({ order: 1.5 })).toEqual(['order']);
  });
  it.each(['license', 'Draft', 'description'])(
    'rejects the unknown key %s instead of dropping it, and names it',
    (key) => {
      expect(sideIssues({ [key]: 'x' })).toEqual([unknownKeyIssue(key)]);
    },
  );
  it('holds a repo and a link to the web', () => {
    expect(sidePaths({ repo: 'javascript:alert(1)' })).toEqual(['repo']);
    expect(sidePaths({ links: [{ label: 'Wiki', href: 'mailto:me@example.com' }] })).toEqual([
      'links.0.href',
    ]);
  });
  it('allows badges only with a repo, and says it of a side project', () => {
    expect(sidePaths({ repo: REPO, badges: [releaseBadge] })).toEqual([]);
    expect(sideMessages({ badges: [releaseBadge] })).toEqual([
      ['badges', 'badges are only allowed when the side project has a repo'],
    ]);
  });
});

describe('sideProjectSchema: where it differs from a product', () => {
  // The picture on its cartridge, declared as a case study's is.
  it('takes a cover of its own, or none, checked with the schema it is given', () => {
    const parsed = sideProject.parse({ ...validSideProject, cover: './tide-tracker/cover.png' });
    expect(parsed.cover).toBe('./tide-tracker/cover.png');
    expect(sidePaths({ cover: 42 })).toEqual(['cover']);
    expect(sideProject.parse(validSideProject).cover).toBeUndefined();
  });
  it.each(['Cover', 'covers'])('rejects the misspelt cover key %s, and names it', (key) => {
    expect(sideIssues({ [key]: './tide-tracker/cover.png' })).toEqual([unknownKeyIssue(key)]);
  });
  it('gives a product no cover', () => {
    const issues = productSchema(z.string()).safeParse({ cover: './cover.png' }).error?.issues;
    expect(issues).toContainEqual(unknownKeyIssue('cover'));
  });
  it('takes screenshots of the shape a product has, at least one when it takes any', () => {
    expect(sidePaths({ screenshots: [shot, { ...shot, caption: 'A caption.' }] })).toEqual([]);
    expect(sidePaths({ screenshots: [] })).toEqual(['screenshots']);
    expect(sidePaths({ screenshots: [{ src: shot.src }] })).toEqual(['screenshots.0.alt']);
    expect(sideIssues({ screenshots: [{ ...shot, title: 'x' }] })).toEqual([
      unknownKeyIssue('title'),
    ]);
  });
  it.each([
    [undefined, undefined, true],
    [REPO, 'MIT', true],
    [REPO, undefined, true],
    [undefined, 'MIT', false],
  ])('repo=%s with licence=%s is valid: %s', (repo, licence, valid) => {
    expect(sideProject.safeParse({ ...validSideProject, repo, licence }).success).toBe(valid);
  });
  it('refuses a licence with no repo, on the licence key, and says why', () => {
    expect(sideMessages({ licence: 'MIT' })).toEqual([
      ['licence', 'licence is only allowed when the side project has a repo'],
    ]);
  });
  it('takes an action, and holds it to a label and a web link', () => {
    expect(sidePaths({ action: { label: 'Get it', href: 'https://example.com' } })).toEqual([]);
    expect(sidePaths({ action: { label: 'Get it' } })).toEqual(['action.href']);
  });
});
