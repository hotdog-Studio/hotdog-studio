// What Lighthouse is run on and held to: the pages of design §6.4, to the budgets of spec §8.7. The
// configuration is made for each run, because the pages depend on what the build holds and the
// address on where the candidate is.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PHOTO_MANIFEST } from '../../src/lib/photo-manifest';

export interface BuiltPages {
  readonly projects: readonly string[];
  /** The pages under /side-quests: case studies and side quests alike. */
  readonly sideQuestPages: readonly string[];
  readonly albums: readonly { readonly slug: string; readonly date: string }[];
}

export interface Measured {
  readonly path: string;
  readonly performance: number; // the lowest score, from 0 to 1
  readonly scriptBytes: number; // the most script the page may load, in bytes as they are sent
}

/** The budgets that every page is held to. */
export const EVERY_PAGE: { accessibility: 1; bestPractices: 0.95; seo: 0.95; layoutShift: 0.05 } = {
  accessibility: 1,
  bestPractices: 0.95,
  seo: 0.95,
  layoutShift: 0.05,
};

/** The spec's "15 KB compressed", for the kinds of page that load a script: a project's and a side
 * quest's page, for the slot, an album, /quality and, for its decks of cards, the home page. */
const SCRIPT_BYTES = 15_000;

/** One budget: an assertion of Lighthouse CI, judged by the median of a page's runs. */
type Assertion = ['error', { [limit: string]: number | string }];

interface Assertions {
  readonly matchingUrlPattern: string;
  readonly assertions: Record<string, Assertion>;
}

export interface LighthouseRc {
  readonly ci: {
    readonly collect: {
      readonly url: string[];
      readonly numberOfRuns: number;
      readonly settings: {
        readonly chromeFlags: string;
        readonly enableErrorReporting: boolean;
        readonly disableFullPageScreenshot: boolean;
        readonly skipAudits: string[];
      };
    };
    readonly assert: { readonly assertMatrix: Assertions[] };
    readonly upload: { readonly target: 'filesystem'; readonly outputDir: string };
  };
}

const page = (path: string, performance = 0.95, scriptBytes = 0): Measured => ({
  path,
  performance,
  scriptBytes,
});

/**
 * The home page, the first project page by name, the first page under /side-quests by name if
 * there is one, the newest album, About and /quality. Throws for a build with no project page or no
 * album.
 */
export function measuredPages(built: BuiltPages): Measured[] {
  const project = [...built.projects].sort()[0];
  if (project === undefined) {
    throw new Error('The build has no project page for Lighthouse to measure');
  }
  const sideQuest = [...built.sideQuestPages].sort()[0];
  const album = [...built.albums].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (album === undefined) throw new Error('The build has no album for Lighthouse to measure');
  return [
    page('/', 0.95, SCRIPT_BYTES),
    page(`/projects/${project}`, 0.95, SCRIPT_BYTES),
    ...(sideQuest === undefined ? [] : [page(`/side-quests/${sideQuest}`, 0.95, SCRIPT_BYTES)]),
    page(`/photos/${album.slug}`, 0.9, SCRIPT_BYTES),
    page('/about'),
    page('/quality', 0.95, SCRIPT_BYTES),
  ];
}

const median = (limit: { minScore: number } | { maxNumericValue: number }): Assertion => [
  'error',
  { ...limit, aggregationMethod: 'median' },
];

/** A pattern that matches one address and no other. */
const exactly = (address: string): string => `^${address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;

export function lighthouseConfig(origin: string, pages: readonly Measured[]): LighthouseRc {
  const address = ({ path }: Measured): string => `${origin}${path}`;
  return {
    ci: {
      collect: {
        url: pages.map(address),
        numberOfRuns: 3,
        settings: {
          // Root in a container cannot use Chrome's sandbox.
          chromeFlags: '--no-sandbox',
          enableErrorReporting: false,
          // No picture of a page. The HTML reports are attached to a public release, and would hold
          // the whole of each page, its last screenshot and a strip of thumbnails: the pages that
          // are measured show the owner's photos. None of this weighs in a score.
          disableFullPageScreenshot: true,
          skipAudits: ['final-screenshot', 'screenshot-thumbnails'],
        },
      },
      assert: {
        assertMatrix: [
          {
            matchingUrlPattern: '.*',
            assertions: {
              'categories:accessibility': median({ minScore: EVERY_PAGE.accessibility }),
              'categories:best-practices': median({ minScore: EVERY_PAGE.bestPractices }),
              'categories:seo': median({ minScore: EVERY_PAGE.seo }),
              'cumulative-layout-shift': median({ maxNumericValue: EVERY_PAGE.layoutShift }),
            },
          },
          ...pages.map((measured) => ({
            matchingUrlPattern: exactly(address(measured)),
            assertions: {
              'categories:performance': median({ minScore: measured.performance }),
              'resource-summary:script:size': median({ maxNumericValue: measured.scriptBytes }),
            },
          })),
        ],
      },
      upload: { target: 'filesystem', outputDir: 'reports/lighthouse' },
    },
  };
}

/** The names of the folders in `folder` that hold a page. */
function pagesUnder(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(folder, entry.name, 'index.html')))
    .map((entry) => entry.name);
}

/** The folders with a page under `<build>/projects` and `<build>/side-quests`, and the manifest's albums. */
export function builtPages(build: string, manifest: string = PHOTO_MANIFEST): BuiltPages {
  const { albums } = JSON.parse(readFileSync(manifest, 'utf8')) as Pick<BuiltPages, 'albums'>;
  return {
    projects: pagesUnder(join(build, 'projects')),
    sideQuestPages: pagesUnder(join(build, 'side-quests')),
    albums,
  };
}
