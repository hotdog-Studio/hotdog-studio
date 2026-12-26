// What the smoke gate does: opens a page with a listener already in it, and, for its control, writes
// a script into one.
import { listenIn } from '../support/policy-violations';

export function open(route: string): void {
  cy.visit(route, { onBeforeLoad: listenIn });
}

// A script written into the page, which the site's content policy does not allow.
export function addInlineScript(): void {
  cy.document().then((page) => {
    const script = page.createElement('script');
    script.textContent = 'document.documentElement.dataset.inlineScriptRan = "yes"';
    page.head.append(script);
  });
}
