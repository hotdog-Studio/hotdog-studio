/** A check the pipeline makes, as `/quality` names and explains it. */
export interface QualityGate {
  readonly id: string;
  readonly label: string;
  readonly description: string;
}

/** The gates, in the order the pipeline reports them. */
export const QUALITY_GATES: readonly QualityGate[] = [
  {
    id: 'unit',
    label: 'Unit and component tests',
    description:
      'Vitest runs the unit and component tests: the content rules, the photo pipeline and each component on its own.',
  },
  {
    id: 'e2e',
    label: 'Browser tests',
    description:
      "Cypress drives a build of made-up content in Chrome, Firefox and WebKit, and at a phone's width.",
  },
  {
    id: 'visual',
    label: 'Visual regression',
    description:
      'Screenshots of each kind of page, in light and dark and at two sizes, are compared with approved pictures.',
  },
  {
    id: 'a11y',
    label: 'Accessibility',
    description:
      'Every page of the real build is checked by axe against WCAG 2.2 AA, in light and in dark, and so are an album with a photo opened and a product page with a screenshot opened, and none may fail; where the cards of a deck overlap and axe cannot decide the contrast of their words, it judges them laid flat, as the page prints.',
  },
  {
    id: 'smoke',
    label: 'Smoke test',
    description:
      'Every page of the real build must load with a title and one main heading, and without an error or a blocked resource.',
  },
  {
    id: 'links',
    label: 'Links',
    description:
      'Every link on the site is followed, apart from the one to LinkedIn, which turns every program away, and a broken one fails the run.',
  },
  {
    id: 'privacy',
    label: 'Photo privacy',
    description:
      'Every image file in the build is read, and one that still carries camera or location data fails the run.',
  },
  {
    id: 'lighthouse',
    label: 'Lighthouse',
    description:
      'Lighthouse measures the home page, a product page, a side-project page when the site has one, an album, the About page and this one for performance, accessibility, best practices and SEO, against fixed budgets.',
  },
  {
    id: 'container',
    label: 'Container',
    description:
      'The image that serves the site is checked for its security headers, caching, compression and redirects, and for running without root.',
  },
  {
    id: 'placeholders',
    label: 'Placeholders',
    description:
      'The built pages are searched for text that was left for the owner to fill in, and for a file they link to that is not there yet.',
  },
];
