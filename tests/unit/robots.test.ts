import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The file is static, so nothing else ties its one address to the site's.
it("robots.txt allows everything and names the sitemap at the site's own address", () => {
  expect(import.meta.env.SITE).toBe('https://hotdog.studio');
  expect(readFileSync('public/robots.txt', 'utf8').trimEnd().split(/\r?\n/)).toEqual([
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${import.meta.env.SITE}/sitemap-index.xml`,
  ]);
});
