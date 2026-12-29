import { z } from 'astro/zod';
import { nonEmpty, WEB_URL_ERROR } from './schema-helpers';

/** How a case study relates to its source code. It decides which other fields apply. */
export const SOURCES = ['public', 'sanitized', 'private'] as const;
export type Source = (typeof SOURCES)[number];

/** The hosts a badge image may come from. */
const BADGE_HOSTS: ReadonlySet<string> = new Set(['img.shields.io', 'github.com']);

/**
 * True for an https URL on a badge host. The host is compared whole, so lookalikes such as
 * `img.shields.io.evil.example` and `img.shields.io@evil.example` fail.
 *
 * Total on purpose: a string that does not parse is `false`, never a thrown `TypeError`. Zod runs
 * a refinement even after the URL check has failed, and a throw there would crash the build.
 */
function isBadgeImageUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname } = new URL(value);
  return protocol === 'https:' && BADGE_HOSTS.has(hostname);
}

/** The widest place for a badge: the source panel on the narrowest screen, 320px, has 254px. */
const BADGE_WIDEST = 250;
const BADGE_WIDTH_ERROR = `A badge needs its picture's width: whole pixels, from 1 to ${BADGE_WIDEST}`;

export const badgeSchema = z.object({
  label: nonEmpty(),
  src: z.httpUrl({ error: WEB_URL_ERROR }).refine(isBadgeImageUrl, {
    error: 'Badge images must be https links on img.shields.io or github.com',
    // Skip the host check once the URL check has failed, so a malformed `src` is reported once.
    when: ({ issues }) => issues.length === 0,
  }),
  href: z.httpUrl({ error: WEB_URL_ERROR }),
  // The picture's own width. The page holds a place this wide before another server has drawn it.
  width: z
    .int({ error: BADGE_WIDTH_ERROR })
    .min(1, { error: BADGE_WIDTH_ERROR })
    .max(BADGE_WIDEST, { error: BADGE_WIDTH_ERROR }),
});
export type Badge = z.output<typeof badgeSchema>;

/**
 * Frontmatter of a case study (the About design, §5.1). `cover` is the schema for the optional
 * cover image: Astro's `image()` in the content collection, a plain string in tests.
 *
 * Strict, so a misspelt key fails the build and names the key. Zod would otherwise drop it:
 * `Draft: true` would publish the study, and `liveURL` would lose the link without a word.
 * The cross-field rules are issues on the field that needs fixing, so a build error names it.
 */
export function caseStudySchema<C extends z.ZodType>(cover: C) {
  return z
    .strictObject({
      title: nonEmpty(),
      summary: nonEmpty().max(160),
      source: z.enum(SOURCES),
      repo: z.httpUrl({ error: WEB_URL_ERROR }).optional(),
      privateNote: nonEmpty().optional(),
      liveUrl: z.httpUrl({ error: WEB_URL_ERROR }).optional(),
      stack: z.array(nonEmpty()).min(1),
      role: nonEmpty().optional(),
      period: nonEmpty().optional(),
      order: z.int().optional(),
      badges: z.array(badgeSchema).optional(),
      cover: cover.optional(),
      draft: z.boolean().default(false),
    })
    .superRefine((study, ctx) => {
      const report = (field: string, message: string) =>
        ctx.addIssue({ code: 'custom', path: [field], message });
      const isPrivate = study.source === 'private';
      const isSanitized = study.source === 'sanitized';

      if (!isPrivate && study.repo === undefined) {
        report('repo', 'repo is required when source is "public" or "sanitized"');
      }
      if (isPrivate && study.repo !== undefined) {
        report('repo', 'repo must be absent when source is "private"');
      }
      if (isSanitized && study.privateNote === undefined) {
        report('privateNote', 'privateNote is required when source is "sanitized"');
      }
      if (!isSanitized && study.privateNote !== undefined) {
        report('privateNote', 'privateNote is only allowed when source is "sanitized"');
      }
      if (isPrivate && study.badges !== undefined) {
        report('badges', 'badges are only allowed when source is "public" or "sanitized"');
      }
    });
}

/** A link a project page offers: its main button, or one of the extra links. */
export const linkSchema = z.strictObject({
  label: nonEmpty(),
  href: z.httpUrl({ error: WEB_URL_ERROR }),
});
export type ProjectLink = z.output<typeof linkSchema>;

/** One screenshot of a project or a side quest: at least one, when there is a list of them. */
const screenshotList = <I extends z.ZodType>(image: I) =>
  z.array(z.strictObject({ src: image, alt: nonEmpty(), caption: nonEmpty().optional() })).min(1);

/**
 * The keys of a project page and of a side quest's page, which has the same structure. What the
 * two differ in is given: the schema of the main button and of the list of screenshots.
 */
function pageSchema<A extends z.ZodType, S extends z.ZodType>(action: A, screenshots: S) {
  return z.strictObject({
    name: nonEmpty(),
    tagline: nonEmpty().max(80),
    summary: nonEmpty().max(160),
    kind: nonEmpty().max(40),
    repo: z.httpUrl({ error: WEB_URL_ERROR }).optional(),
    licence: nonEmpty().optional(),
    action,
    links: z.array(linkSchema).optional(),
    stack: z.array(nonEmpty()).min(1),
    badges: z.array(badgeSchema).optional(),
    screenshots,
    order: z.int(),
    draft: z.boolean().default(false),
  });
}

/** Records an issue on the field that needs fixing. */
const reporter = (ctx: z.RefinementCtx) => (field: string, message: string) =>
  ctx.addIssue({ code: 'custom', path: [field], message });

/** A licence and badges describe a repository, so neither goes without one. */
function refuseWithoutRepo(
  page: { repo?: unknown; licence?: unknown; badges?: unknown },
  noun: 'project' | 'side quest',
  report: (field: string, message: string) => void,
): void {
  if (page.repo !== undefined) return;
  if (page.licence !== undefined) {
    report('licence', `licence is only allowed when the ${noun} has a repo`);
  }
  if (page.badges !== undefined) {
    report('badges', `badges are only allowed when the ${noun} has a repo`);
  }
}

/**
 * Frontmatter of a project (docs/superpowers/specs/2026-12-24-product-pages-design.md, §5).
 * `image` is the schema of one screenshot's `src`: Astro's `image()` in the content collection, a
 * plain string in tests.
 *
 * Strict, so a misspelt key fails the build and names the key. Zod would otherwise drop it:
 * `Draft: true` would publish the project, and `license` would lose the licence without a word.
 * The cross-field rules are issues on the field that needs fixing, so a build error names it.
 */
export function projectSchema<I extends z.ZodType>(image: I) {
  return pageSchema(linkSchema, screenshotList(image)).superRefine((project, ctx) => {
    const report = reporter(ctx);
    if (project.repo !== undefined && project.licence === undefined) {
      report('licence', 'licence is required when the project has a repo');
    }
    refuseWithoutRepo(project, 'project', report);
  });
}

/**
 * Frontmatter of a side quest: a project's, except that it need not have a screenshot or a main
 * button, that a repository may have no licence, and that it may name a `cover`, the picture on its
 * cartridge. `image` is as for `projectSchema`.
 */
export function sideQuestSchema<I extends z.ZodType>(image: I) {
  return pageSchema(linkSchema.optional(), screenshotList(image).optional())
    .extend({ cover: image.optional() })
    .superRefine((quest, ctx) => refuseWithoutRepo(quest, 'side quest', reporter(ctx)));
}

/** One job in the work history. Strict, so that `Title` fails instead of being dropped. */
const roleSchema = z.strictObject({
  employer: nonEmpty(),
  title: nonEmpty(),
  period: nonEmpty(),
  summary: nonEmpty().optional(),
  points: z.array(nonEmpty()).optional(),
});
export type Role = z.output<typeof roleSchema>;

/** A named group of skills, such as the languages. */
const skillGroupSchema = z.strictObject({
  group: nonEmpty(),
  items: z.array(nonEmpty()).min(1),
});
export type SkillGroup = z.output<typeof skillGroupSchema>;

/** A degree or a certificate. Strict, as a role is. */
const qualificationSchema = z.strictObject({
  title: nonEmpty(),
  issuer: nonEmpty(),
  period: nonEmpty(),
});
export type Qualification = z.output<typeof qualificationSchema>;

/**
 * Frontmatter of the about page (the About design, §5.3). `headshot` is the schema for the optional
 * image. Strict, like the case studies, so a misspelt `headShot` fails instead of being dropped.
 */
export function aboutSchema<C extends z.ZodType>(headshot: C) {
  return z.strictObject({
    headshot: headshot.optional(),
    history: z.array(roleSchema).default([]),
    skills: z.array(skillGroupSchema).default([]),
    qualifications: z.array(qualificationSchema).default([]),
  });
}
