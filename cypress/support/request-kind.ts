// Sorts a URL a page asked for. No Cypress global here: a unit test imports this file.

export type RequestKind = 'local' | 'badge' | 'unexpected';

// The two hosts the site's CSP allows images from. An origin names the scheme and the port too, so
// plain http is not a badge.
const SHIELDS = 'https://img.shields.io';
const GITHUB = 'https://github.com';

export function requestKind(url: string, siteOrigin: string): RequestKind {
  if (!URL.canParse(url)) return 'unexpected';
  const { origin, pathname } = new URL(url);
  if (origin === siteOrigin) return 'local';
  // GitHub serves far more than images, so only an .svg there counts. The path, not the query.
  if (origin === SHIELDS || (origin === GITHUB && pathname.endsWith('.svg'))) return 'badge';
  return 'unexpected';
}
