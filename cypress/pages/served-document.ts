// What a page holds as the server sent it, read from a parsed document. No command here: the
// functions of served.ts fetch a page and hand it over, and the self-check hands over one of its own.
//
// An element is given as its start tag, never as itself. Cypress takes a parsed element for a page
// element, and its `have.length` drops those that are in no window, as none of these are.

function startTags(document: Document, selector: string): string[] {
  return Array.from(document.querySelectorAll(selector), (element) => {
    // Without its children, so that a tag on <html> does not print the whole page.
    return (element.cloneNode(false) as Element).outerHTML;
  });
}

// A script of JSON-LD is data, which no browser runs, so neither function below counts it.
const JSON_LD = '[type="application/ld+json"]';

export function scripts(document: Document): string[] {
  return startTags(document, `script:not(${JSON_LD})`);
}

export function inlineScripts(document: Document): string[] {
  return startTags(document, `script:not([src]):not(${JSON_LD})`);
}

// The text of each JSON-LD block.
export function dataBlocks(document: Document): string[] {
  return Array.from(
    document.querySelectorAll(`script${JSON_LD}`),
    (block) => block.textContent ?? '',
  );
}

// The site's own module scripts, as Astro writes them.
export function moduleScripts(document: Document): string[] {
  return startTags(document, 'script[type="module"][src^="/_astro/"]');
}

export function styleAttributes(document: Document): string[] {
  return startTags(document, '[style]');
}

export function styleElements(document: Document): string[] {
  return startTags(document, 'style');
}

// The page's icon links, in document order.
export function iconLinks(document: Document): string[] {
  return startTags(document, 'link[rel="icon"], link[rel="apple-touch-icon"]');
}
