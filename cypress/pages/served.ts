// A page as the server sends it, for what the live DOM cannot say: Cypress adds a script to every
// page it loads.
//
// Nothing here yields a parsed element. Cypress takes one for a page element, and its `have.length`
// drops those that are in no window, as none of these are: `have.length 0` would pass on a page full
// of scripts. So an element is yielded as its start tag, which a failure can also show.

export function html(path: string): Cypress.Chainable<Document> {
  return cy
    .request<string>(path)
    .its('body')
    .then((body) => new DOMParser().parseFromString(body, 'text/html'));
}

// The end of the text as sent: a parser moves what comes after </html> back inside, so only the text
// shows it.
export function ending(path: string): Cypress.Chainable<string> {
  return cy
    .request<string>(path)
    .its('body')
    .then((body) => body.trimEnd().slice(-60));
}

export function lang(path: string): Cypress.Chainable<string | null> {
  // The cast, because the types of then() take a null for "keep the subject", which Cypress does
  // only for undefined.
  return html(path).then((document) =>
    document.documentElement.getAttribute('lang'),
  ) as Cypress.Chainable<string | null>;
}

function startTags(path: string, selector: string): Cypress.Chainable<string[]> {
  return html(path).then((document) =>
    Array.from(document.querySelectorAll(selector), (element) => {
      // Without its children, so that a tag on <html> does not print the whole page.
      return (element.cloneNode(false) as Element).outerHTML;
    }),
  );
}

// A script of JSON-LD is data, which no browser runs, so neither function below counts it.
const JSON_LD = '[type="application/ld+json"]';

export function scripts(path: string): Cypress.Chainable<string[]> {
  return startTags(path, `script:not(${JSON_LD})`);
}

export function inlineScripts(path: string): Cypress.Chainable<string[]> {
  return startTags(path, `script:not([src]):not(${JSON_LD})`);
}

// The text of each JSON-LD block.
export function dataBlocks(path: string): Cypress.Chainable<string[]> {
  return html(path).then((document) =>
    Array.from(document.querySelectorAll(`script${JSON_LD}`), (block) => block.textContent ?? ''),
  );
}

// The address in each <loc> of a sitemap, or of a sitemap index.
export function sitemapAddresses(path: string): Cypress.Chainable<string[]> {
  return cy
    .request<string>(path)
    .its('body')
    .then((body) =>
      Array.from(
        new DOMParser().parseFromString(body, 'application/xml').querySelectorAll('loc'),
        (loc) => loc.textContent ?? '',
      ),
    );
}

// The site's own module scripts, as Astro writes them.
export function moduleScripts(path: string): Cypress.Chainable<string[]> {
  return startTags(path, 'script[type="module"][src^="/_astro/"]');
}

export function styleAttributes(path: string): Cypress.Chainable<string[]> {
  return startTags(path, '[style]');
}

export function styleElements(path: string): Cypress.Chainable<string[]> {
  return startTags(path, 'style');
}

// The page's icon links as the server sends them, in document order.
export function iconLinks(path: string): Cypress.Chainable<string[]> {
  return startTags(path, 'link[rel="icon"], link[rel="apple-touch-icon"]');
}

export function status(path: string): Cypress.Chainable<number> {
  // A 404 is an answer here, not a reason for the request to fail the test.
  return cy.request({ url: path, failOnStatusCode: false }).its('status');
}

export function contentType(path: string): Cypress.Chainable<string> {
  return cy.request(path).its('headers').its('content-type') as Cypress.Chainable<string>;
}

// The content of every meta whose property or name is `key`.
export function metas(path: string, key: string): Cypress.Chainable<string[]> {
  return html(path).then((document) =>
    Array.from(
      document.querySelectorAll(`meta[property="${key}"], meta[name="${key}"]`),
      (tag) => tag.getAttribute('content') ?? '',
    ),
  );
}

// The href of every canonical link.
export function canonicals(path: string): Cypress.Chainable<string[]> {
  return html(path).then((document) =>
    Array.from(
      document.querySelectorAll('link[rel="canonical"]'),
      (link) => link.getAttribute('href') ?? '',
    ),
  );
}

// How many pixels wide a PNG is: bytes 16 to 19 of the file, big-endian, in its first chunk.
export function pngWidth(path: string): Cypress.Chainable<number> {
  return cy
    .request<string>({ url: path, encoding: 'binary' })
    .its('body')
    .then((body) =>
      [16, 17, 18, 19].reduce((width, at) => width * 256 + body.charCodeAt(at), 0),
    ) as Cypress.Chainable<number>;
}
