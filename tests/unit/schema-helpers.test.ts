import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { nonEmpty, WEB_URL_ERROR } from '../../src/lib/schema-helpers';
import { siteConfigSchema } from '../../src/lib/site-config-schema';

const messages = (schema: ReturnType<typeof nonEmpty>, value: unknown) =>
  schema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe('nonEmpty', () => {
  it('takes text', () => expect(nonEmpty().parse('x')).toBe('x'));

  it('refuses an empty string, and says why', () =>
    expect(messages(nonEmpty(), '')).toEqual(['Must not be empty']));

  it('refuses a value that is not text', () => expect(nonEmpty().safeParse(1).success).toBe(false));
});

describe('WEB_URL_ERROR', () => {
  it('says which links are web links', () =>
    expect(WEB_URL_ERROR).toBe('Must be a web link starting with http:// or https://'));
});

describe("the site config's text fields", () => {
  it.each(['name', 'jobTitle', 'tagline', 'pitch'])(
    'refuses an empty %s in the same words',
    (key) => {
      const issues = siteConfigSchema.safeParse({ [key]: '' }).error?.issues ?? [];

      expect(issues.filter((issue) => issue.path[0] === key).map((issue) => issue.message)).toEqual(
        ['Must not be empty'],
      );
    },
  );
});

/** Every `.ts` and `.astro` file under a folder, as paths with forward slashes. */
const sourceFiles = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.(ts|astro)$/.test(name))
    .map((name) => join(folder, name).replaceAll('\\', '/'));

// A second copy of a message is a second rule waiting to drift.
describe('the shared messages', () => {
  it.each(['Must not be empty', 'Must be a web link starting with http:// or https://'])(
    '%j is written in one file only',
    (sentence) => {
      const files = ['src', 'scripts']
        .flatMap(sourceFiles)
        .filter((file) => readFileSync(file, 'utf8').includes(sentence));

      expect(files).toEqual(['src/lib/schema-helpers.ts']);
    },
  );
});
