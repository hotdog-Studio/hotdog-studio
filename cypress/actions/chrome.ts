// What only Chrome can be told, through its DevTools protocol: the gates that use these run in
// Chrome alone.
export type Scheme = 'light' | 'dark';

function devtools(command: string, params: Record<string, unknown>): void {
  cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
}

// The scheme is the browser's, not the page's: nothing on the site switches it. Motion is turned
// down with it, so that a picture never catches a transition half way.
export function showIn(scheme: Scheme): void {
  devtools('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: scheme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
}

// Chrome keeps no file from one page to the next. With a larger copy of a photo at hand it draws
// that one scaled down, and which copies are at hand depends on what was looked at before.
export function forgetFiles(): void {
  devtools('Network.clearBrowserCache', {});
  devtools('Network.setCacheDisabled', { cacheDisabled: true });
}
