import { z } from 'astro/zod';

/** How a case study relates to its source code. It decides which other fields apply. */
export const SOURCES = ['public', 'sanitized', 'private'] as const;
export type Source = (typeof SOURCES)[number];

/**
 * The message for a link that is not http or https. The link fields use `z.httpUrl()` because
 * `z.url()` also accepts `javascript:` and `mailto:`.
 */
const WEB_URL_ERROR = 'Must be a web link starting with http:// or https://';

/** Text a person has to write. An empty string satisfies `z.string()` but says nothing. */
const nonEmpty = () => z.string().min(1, { error: 'Must not be empty' });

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

export const badgeSchema = z.object({
  label: nonEmpty(),
  src: z.httpUrl({ error: WEB_URL_ERROR }).refine(isBadgeImageUrl, {
    error: 'Badge images must be https links on img.shields.io or github.com',
    // Skip the host check once the URL check has failed, so a malformed `src` is reported once.
    when: ({ issues }) => issues.length === 0,
  }),
  href: z.httpUrl({ error: WEB_URL_ERROR }),
});
export type Badge = z.output<typeof badgeSchema>;

/**
 * Frontmatter of a case study (spec §5.2). `cover` is the schema for the optional cover image:
 * Astro's `image()` in the content collection, a plain string in tests.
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

/** A link a product page offers: its main button, or one of the extra links. */
export const linkSchema = z.strictObject({
  label: nonEmpty(),
  href: z.httpUrl({ error: WEB_URL_ERROR }),
});
export type ProductLink = z.output<typeof linkSchema>;

/**
 * Frontmatter of a product (design §5). `image` is the schema of one screenshot's `src`: Astro's
 * `image()` in the content collection, a plain string in tests.
 *
 * Strict, so a misspelt key fails the build and names the key. Zod would otherwise drop it:
 * `Draft: true` would publish the product, and `license` would lose the licence without a word.
 * The cross-field rules are issues on the field that needs fixing, so a build error names it.
 */
export function productSchema<I extends z.ZodType>(image: I) {
  return z
    .strictObject({
      name: nonEmpty(),
      tagline: nonEmpty().max(80),
      summary: nonEmpty().max(160),
      kind: nonEmpty().max(40),
      repo: z.httpUrl({ error: WEB_URL_ERROR }).optional(),
      licence: nonEmpty().optional(),
      action: linkSchema,
      links: z.array(linkSchema).optional(),
      stack: z.array(nonEmpty()).min(1),
      badges: z.array(badgeSchema).optional(),
      screenshots: z
        .array(z.strictObject({ src: image, alt: nonEmpty(), caption: nonEmpty().optional() }))
        .min(1),
      order: z.int(),
      draft: z.boolean().default(false),
    })
    .superRefine((product, ctx) => {
      const report = (field: string, message: string) =>
        ctx.addIssue({ code: 'custom', path: [field], message });
      const hasRepo = product.repo !== undefined;

      if (hasRepo && product.licence === undefined) {
        report('licence', 'licence is required when the product has a repo');
      }
      if (!hasRepo && product.licence !== undefined) {
        report('licence', 'licence is only allowed when the product has a repo');
      }
      if (!hasRepo && product.badges !== undefined) {
        report('badges', 'badges are only allowed when the product has a repo');
      }
    });
}

/**
 * Not strict: each entry arrives with the positional `id` that `withPositionalIds` adds for the
 * `file()` loader, and this schema drops it.
 */
export const sideProjectSchema = z.object({
  name: nonEmpty(),
  description: nonEmpty(),
  repo: z.httpUrl({ error: WEB_URL_ERROR }),
});
export type SideProject = z.output<typeof sideProjectSchema>;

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

/**
 * Frontmatter of the about page (design §5.3). `headshot` is the schema for the optional image.
 * Strict, like the case studies, so a misspelt `headShot` fails instead of being dropped.
 */
export function aboutSchema<C extends z.ZodType>(headshot: C) {
  return z.strictObject({
    headshot: headshot.optional(),
    history: z.array(roleSchema).default([]),
    skills: z.array(skillGroupSchema).default([]),
  });
}
