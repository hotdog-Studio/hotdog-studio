import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  aboutSchema,
  caseStudySchema,
  projectSchema,
  sideQuestSchema,
} from './lib/content-schemas';
import { modePaths, resolveSiteMode } from './lib/site-mode';

/** `src/content` for the real build, `fixtures/content` for the fixture build (`SITE_MODE`). */
const base = modePaths[resolveSiteMode(process.env.SITE_MODE)].contentDir;

/** Case studies. The entry id is the file name without `.md`, which is the URL slug. */
const caseStudies = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/case-studies` }),
  schema: ({ image }) => caseStudySchema(image()),
});

/** Projects. The entry id is the file name without `.md`, which is the URL slug. */
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/projects` }),
  schema: ({ image }) => projectSchema(image()),
});

/**
 * The side quests that have no write-up, each with a page like a project's. The entry id is
 * the file name without `.md`, which is the URL slug under `/side-quests`.
 */
const sideQuests = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/side-quests` }),
  schema: ({ image }) => sideQuestSchema(image()),
});

/** The bio. One entry, with the id `about`. */
const about = defineCollection({
  loader: glob({ pattern: 'about.md', base }),
  schema: ({ image }) => aboutSchema(image()),
});

export const collections = { caseStudies, projects, sideQuests, about };
