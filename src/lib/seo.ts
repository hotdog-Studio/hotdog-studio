/** What a page's head says to search engines and link previews. */
import type { SiteConfig } from './site-config-schema';

/** A picture for a link preview. `src` is a whole address, or a path from this site's root. */
export interface SocialImage {
  src: string;
  alt: string;
}

/** The site's own picture, for a page with none. `npm run icons` draws it. */
export function defaultSocialImage(name: string): SocialImage {
  return { src: '/og-default.png', alt: `The hotdog.studio icon above the name ${name}` };
}

/** A page's title: `Page · Name`, and `Name · Job title` for the home page, which has no title. */
export function pageTitle(site: Pick<SiteConfig, 'name' | 'jobTitle'>, title?: string): string {
  return title ? `${title} · ${site.name}` : `${site.name} · ${site.jobTitle}`;
}

/** The one address of a page: without a trailing slash, except for the home page's `/`. */
export function canonicalUrl(site: string, pathname: string): string {
  return new URL(pathname.replace(/\/$/, '') || '/', site).href;
}

/** schema.org's description of the person the site is about, whose home page is at `url`. */
export function personJsonLd(
  site: Pick<SiteConfig, 'name' | 'jobTitle' | 'links'>,
  url: string,
): Record<string, unknown> {
  const { github, linkedin, reelRaffle } = site.links;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    url,
    jobTitle: site.jobTitle,
    sameAs: [github, linkedin, reelRaffle],
  };
}

/**
 * The text of a JSON-LD block. A "<" in a value could close the element (`</script>`), so each is
 * written as an escape, which reads back as the same character.
 */
export function jsonLdText(value: unknown): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

/** A path on this site as a whole address. A whole address is returned as it is. */
export function absoluteUrl(site: string, address: string): string {
  return URL.canParse(address) ? address : new URL(address, site).href;
}
