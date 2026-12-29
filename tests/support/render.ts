import { experimental_AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { parseHTML } from 'linkedom';

/**
 * Renders an Astro component with the Container API and parses the HTML, so a test can query the
 * result like a page. The container renders a fragment, so it is wrapped in a document first.
 */
export async function renderHtml(
  Component: AstroComponentFactory,
  props: Record<string, unknown> = {},
  slots: Record<string, string> = {},
): Promise<Document> {
  const container = await experimental_AstroContainer.create();
  const html = await container.renderToString(Component, { props, slots });
  return parseHTML(`<!doctype html><html><body>${html}</body></html>`).document;
}

/** An element's text as a reader sees it: runs of white space are one space, and the ends are trimmed. */
export const textOf = (element: Element | null | undefined): string | undefined =>
  element?.textContent.replace(/\s+/g, ' ').trim();

/**
 * Renders a whole page, such as the layout, as the page at `path`, with `body` in its slot and
 * `slots` in its named ones. The request's origin is not the site's own, so a tag that echoes the
 * request cannot pass for one that names the site.
 */
export async function renderPage(
  Component: AstroComponentFactory,
  {
    props = {},
    path = '/',
    body = '',
    slots = {},
  }: {
    props?: Record<string, unknown>;
    path?: string;
    body?: string;
    slots?: Record<string, string>;
  } = {},
): Promise<Document> {
  const container = await experimental_AstroContainer.create();
  const html = await container.renderToString(Component, {
    props,
    slots: { ...slots, default: body },
    request: new Request(new URL(path, 'https://unit.test')),
  });
  return parseHTML(html).document;
}
