import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import {
  aboutSchema,
  caseStudySchema,
  productSchema,
  sideProjectSchema,
} from './lib/content-schemas';
import { modePaths, resolveSiteMode } from './lib/site-mode';
import { withPositionalIds } from './lib/yaml-list';

/** `src/content` for the real build, `fixtures/content` for the fixture build (`SITE_MODE`). */
const base = modePaths[resolveSiteMode(process.env.SITE_MODE)].contentDir;

/** Case studies. The entry id is the file name without `.md`, which is the URL slug. */
const caseStudies = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/case-studies` }),
  schema: ({ image }) => caseStudySchema(image()),
});

/** Products. The entry id is the file name without `.md`, which is the URL slug. */
const products = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/products` }),
  schema: ({ image }) => productSchema(image()),
});

/**
 * The smaller projects that have no write-up. `withPositionalIds` gives each entry the id the
 * `file()` loader needs.
 */
const sideProjects = defineCollection({
  loader: file(`${base}/side-projects.yaml`, { parser: withPositionalIds }),
  schema: sideProjectSchema,
});

/** The bio. One entry, with the id `about`. */
const about = defineCollection({
  loader: glob({ pattern: 'about.md', base }),
  schema: ({ image }) => aboutSchema(image()),
});

export const collections = { caseStudies, products, sideProjects, about };
