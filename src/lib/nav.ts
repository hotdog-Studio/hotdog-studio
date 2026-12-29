/**
 * The main navigation (the About design, §4.1), in display order: About first, then the rest, as the
 * home page has its introduction, its products, its side projects and its photos.
 */
export const NAV_ITEMS = [
  { label: 'About', href: '/about' },
  { label: 'Products', href: '/products' },
  { label: 'Side projects', href: '/side-projects' },
  { label: 'Photos', href: '/photos' },
] as const;

/**
 * Whether `href` is the section `pathname` is in, which the header marks with
 * `aria-current="page"`. `/` matches only the home page. Any other `href` matches its own page and
 * every page under it, so Side projects stays current on a case study. One trailing slash is
 * ignored.
 */
export function isCurrent(pathname: string, href: string): boolean {
  const path = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (href === '/') return path === '/';
  return path === href || path.startsWith(`${href}/`);
}
