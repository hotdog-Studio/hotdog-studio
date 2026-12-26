import { defineConfig } from 'cypress';

export default defineConfig({
  // WebKit runs through Playwright's build of it: the playwright-webkit package.
  experimentalWebKitSupport: true,
  retries: 0,
  video: false,
  // Nothing here uses fixtures. Screenshots and downloads go under reports/, which git ignores;
  // the runner gives each pass its own screenshots folder.
  fixturesFolder: false,
  screenshotsFolder: 'reports/cypress/screenshots',
  downloadsFolder: 'reports/cypress/downloads',
  e2e: {
    baseUrl: 'http://127.0.0.1:4321',
    // The second is the proof that the suite's own guards still refuse what they should.
    specPattern: ['cypress/e2e/**/*.cy.ts', 'cypress/self-check/**/*.cy.ts'],
    supportFile: 'cypress/support/e2e.ts',
    // The desktop size. A pass overrides these two, and has to do it under this `e2e` key: a
    // root-level viewport loses to the values here.
    viewportWidth: 1280,
    viewportHeight: 720,
    // A scrollbar that takes room narrows the page: Chrome laid a 320px viewport out 305px wide, and
    // Firefox 303px where it draws classic scrollbars. Playwright's Chromium hid its own, and the
    // tests were written for that. So Chrome is told to hide them, and Firefox to draw them over the
    // page, whatever the machine's own setting. The layout-width line in the sideways-scroll tests
    // fails if a scrollbar takes room all the same.
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium' && browser.name !== 'electron') {
          launchOptions.args.push('--hide-scrollbars');
        }
        if (browser.family === 'firefox') {
          launchOptions.preferences['ui.useOverlayScrollbars'] = 1;
        }
        return launchOptions;
      });
    },
  },
});
