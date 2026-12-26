// The pages of a build, found by walking it, so that a gate checks every one and keeps no list of
// its own.
import { existsSync, readdirSync } from 'node:fs';

const isPage = (file: string): boolean => file.endsWith('.html');
const forward = (file: string): string => file.replaceAll('\\', '/');

/**
 * The HTML files under `folder`, from it, with forward slashes, in order. Throws when there is none,
 * because a gate that looked at nothing has not passed.
 */
export function pageFiles(folder: string): string[] {
  const found = existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' })
    : [];
  const pages = found.filter(isPage).map(forward).sort();
  if (pages.length === 0) throw new Error(`${folder}/ holds no page. Run \`npm run build\` first`);
  return pages;
}

/** `about/index.html` is `/about`, `404.html` is `/404` and `index.html` is `/`. In order. */
export function routesOf(files: readonly string[]): string[] {
  return files
    .filter(isPage)
    .map((file) => `/${forward(file).replace(/(^|\/)index\.html$|\.html$/, '')}`)
    .sort();
}

/** The address of every page of the build in `folder`, as a visitor asks for it. */
export function builtRoutes(folder: string): string[] {
  return routesOf(pageFiles(folder));
}
