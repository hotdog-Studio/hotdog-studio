// The quality page: the status line, the gates and the counts, and the HTML it is served as.
import * as read from './read';
import * as servedPage from './served';
import * as sitePage from './site';

// Found by the attribute the script writes to: a status role takes no name from its own text.
function statusLine(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('[data-quality-status]');
}

// The list items, each a gate's heading, description, result and figures.
function gates(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('list', { name: 'Gates' }).children<HTMLElement>('li');
}

// Empty until the summary's answer has been drawn.
export function statusText(): Cypress.Chainable<string> {
  return read.text(statusLine());
}

export function statusLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return statusLine().oneByRole('link', { name });
}

// The drawn height of each link in the status line: the lowest of the boxes it is drawn as. Inline
// text that wraps has a box for each line, and measured all together it would look tall enough.
export function statusLinkHeights(): Cypress.Chainable<number[]> {
  return statusLine()
    .find<HTMLElement>('a')
    .then(($links) =>
      $links.toArray().map((link) => {
        const heights = Array.from(link.getClientRects(), (box) => box.height);
        // A link that is not drawn has no box, and no height.
        return heights.length === 0 ? 0 : Math.min(...heights);
      }),
    );
}

export function gateNames(): Cypress.Chainable<string[]> {
  return read.texts(gates().find<HTMLElement>('h2'));
}

// '' where no result is drawn.
export function gateStatuses(): Cypress.Chainable<string[]> {
  return read.texts(gates().find<HTMLElement>('[data-gate-status]'));
}

// Each gate's figures as one line of text.
export function gateFigures(): Cypress.Chainable<string[]> {
  return read.texts(gates().find<HTMLElement>('[data-gate-figures]'));
}

export function counts(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.region('In this build').getByRole('definition'));
}

// Where each gate starts, and then where the footer starts, down the page and not the window.
export function tops(): Cypress.Chainable<number[]> {
  return gates().then(($gates) =>
    sitePage.footer().then(($footer) =>
      cy.window().then((page) =>
        [...$gates.toArray(), ...$footer.toArray()].map((element) => {
          return read.box(Cypress.$(element)).y + page.scrollY;
        }),
      ),
    ),
  );
}

// The two below read the HTML as served, before any script. Its parser runs none, so it reads what
// is in a <noscript> as elements.
export function servedGateSentences(): Cypress.Chainable<string[]> {
  return servedPage.html('/quality').then((document) =>
    Array.from(document.querySelectorAll('[data-gate-description]'), (sentence) => {
      return read.collapse(sentence.textContent ?? '');
    }),
  );
}

export function servedNoscriptLinks(): Cypress.Chainable<string[]> {
  return servedPage.html('/quality').then((document) =>
    Array.from(document.querySelectorAll('noscript a'), (link) => {
      return link.getAttribute('href') ?? '';
    }),
  );
}
