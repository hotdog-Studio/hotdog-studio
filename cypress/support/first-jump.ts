// A browser's jump to the part of the page that its address names.

/**
 * Has the jump made again where it was made too early. In Cypress, Firefox at times lays a page out,
 * and jumps, before any of its stylesheets is there. The page grows shorter as they come and is left
 * at its end, and Firefox does not jump again. A page opened in Firefox itself waits for them. The new
 * jump comes once the page is loaded, before the page's own scripts are told so. No other browser was
 * seen to do this: there, an early jump would be a fault of the site's, and is left for a test to find.
 */
export function jumpOnceStyled(page: Window): void {
  if (!Cypress.isBrowser('firefox')) return;
  const { document } = page;
  let early = false;
  document.addEventListener('scroll', () => {
    const sheets = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
    early ||= [...sheets].some((link) => link.sheet === null);
  });
  const jump = (): void => {
    if (early) document.getElementById(page.location.hash.slice(1))?.scrollIntoView();
  };
  page.addEventListener('pageshow', jump, { once: true });
}
