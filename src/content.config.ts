import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  aboutSchema,
  caseStudySchema,
  productSchema,
  sideProjectSchema,
} from './lib/content-schemas';
import { modePaths, resolveSiteMode } from './lib/site-mode';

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
 * The smaller projects that have no write-up, each with a page like a product's. The entry id is
 * the file name without `.md`, which is the URL slug under `/side-projects`.
 */
const sideProjects = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/side-projects` }),
  schema: ({ image }) => sideProjectSchema(image()),
});

/** The bio. One entry, with the id `about`. */
const about = defineCollection({
  loader: glob({ pattern: 'about.md', base }),
  schema: ({ image }) => aboutSchema(image()),
});

export const collections = { caseStudies, products, sideProjects, about };
