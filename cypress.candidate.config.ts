// The browser gates that run against the candidate (spec §8.5 and §8.6): every page of the real
// build, in Chrome. `npm run test:prod` starts them, one spec to a stage.
import { readFileSync } from 'node:fs';
import { defineConfig } from 'cypress';
import base from './cypress.config';
import { setAsideLine } from './cypress/support/a11y-audit';
import { resultsIn } from './scripts/prod/results';
import { builtRoutes } from './scripts/prod/routes';

interface Album {
  slug: string;
  date: string;
}

/** The album with the latest date in the photo manifest of the build. */
function newestAlbum(): string {
  const { albums } = JSON.parse(readFileSync('src/generated/photos.json', 'utf8')) as {
    albums: Album[];
  };
  const [newest] = albums.toSorted((a, b) => b.date.localeCompare(a.date));
  if (newest === undefined)
    throw new Error('The build has no album: the lightbox cannot be checked');
  return `/photos/${newest.slug}`;
}

export default defineConfig({
  ...base,
  e2e: {
    ...base.e2e,
    baseUrl: process.env.CANDIDATE_URL ?? 'http://127.0.0.1:8088',
    specPattern: 'cypress/candidate/**/*.cy.ts',
    expose: { routes: builtRoutes('dist'), newestAlbum: newestAlbum() },
    setupNodeEvents(on, config) {
      base.e2e?.setupNodeEvents?.(on, config);
      const a11yResult = resultsIn('reports/a11y/results.json');
      on('task', {
        // Says what the gate did not judge, as it keeps the entry that holds the count.
        a11yResult: (entry: Parameters<typeof setAsideLine>[0]) => {
          const line = setAsideLine(entry);
          if (line !== undefined) console.log(line);
          return a11yResult(entry);
        },
        smokeResult: resultsIn('reports/smoke/results.json'),
      });
    },
  },
});
