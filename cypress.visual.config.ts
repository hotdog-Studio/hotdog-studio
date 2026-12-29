// The visual gate's run of Cypress (spec §8.4): Chrome only, the fixture build, one picture a test.
import { defineConfig } from 'cypress';
import base from './cypress.config';
import { resultsIn } from './scripts/prod/results';
import { compare } from './scripts/visual/compare';

const record = resultsIn('reports/visual/results.json');

export default defineConfig({
  ...base,
  screenshotsFolder: 'reports/visual/actual',
  e2e: {
    ...base.e2e,
    specPattern: 'cypress/visual/**/*.cy.ts',
    // In place of the base configuration's handler and not beside it: only one is relied on.
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium') {
          // A picture is the size of the viewport only in a window that is larger than it, at one
          // device pixel to a CSS pixel. No scrollbar may take room, as in the functional suite.
          launchOptions.args.push(
            '--hide-scrollbars',
            '--window-size=1600,1300',
            '--force-device-scale-factor=1',
            // Every tile is drawn whole. Chrome would draw again only the part that changed, and the
            // edge of something tilted then differs with the order in which things arrived.
            '--disable-partial-raster',
          );
        }
        return launchOptions;
      });
      on('task', {
        async comparePicture(input: { name: string; actual: string }) {
          const found = await compare({ ...input, update: process.env['VISUAL_UPDATE'] === '1' });
          record(found);
          return found;
        },
      });
    },
  },
});
