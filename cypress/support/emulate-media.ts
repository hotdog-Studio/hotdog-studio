// What Chrome is told of the media that the page is shown on, through its DevTools protocol.
export type Scheme = 'light' | 'dark';

/**
 * The colour scheme, with motion turned down so that nothing is caught half way through a
 * transition, and the media type: 'print' shows the page as it would be printed, '' as usual.
 */
export function emulateMedia(scheme: Scheme, media: '' | 'print' = ''): void {
  devtools('Emulation.setEmulatedMedia', {
    media,
    features: [
      { name: 'prefers-color-scheme', value: scheme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
}

export function devtools(command: string, params: Record<string, unknown>): void {
  cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
}
