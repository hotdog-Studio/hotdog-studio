import { z } from 'astro/zod';
import { nonEmpty, WEB_URL_ERROR } from './schema-helpers';

/** The site config (spec §5.1). */
export const siteConfigSchema = z.object({
  name: nonEmpty(),
  jobTitle: nonEmpty(),
  tagline: nonEmpty(),
  pitch: nonEmpty(),
  email: z.email(),
  links: z.object({
    github: z.httpUrl({ error: WEB_URL_ERROR }),
    linkedin: z.httpUrl({ error: WEB_URL_ERROR }),
    reelRaffle: z.httpUrl({ error: WEB_URL_ERROR }),
    // Two more of the owner's products. The footer lists them; they are not profiles of the owner.
    openMacroBuilder: z.httpUrl({ error: WEB_URL_ERROR }),
    aim: z.httpUrl({ error: WEB_URL_ERROR }),
  }),
  // This site's own source, which /quality links to when it has no results to show.
  repository: z.httpUrl({ error: WEB_URL_ERROR }),
  // A second "/" or a backslash after the first makes a browser read the value as another host
  // ("//host", "/\host"), so a path on this site starts with a single "/".
  // Left out while there is no CV: "Download CV" is then no link, and the placeholder gate says so.
  cv: z
    .string()
    .regex(/^\/(?![/\\])/, {
      error: 'Must start with a single "/", such as /cv/thomas-southcott.pdf',
    })
    .optional(),
  openToWork: z
    .object({ enabled: z.boolean(), message: z.string() })
    .superRefine((openToWork, ctx) => {
      if (openToWork.enabled && openToWork.message.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['message'],
          message: 'message must not be empty while openToWork is enabled',
        });
      }
    }),
});
export type SiteConfig = z.output<typeof siteConfigSchema>;

/** Validates a site config when the build starts, and throws a readable error if it is wrong. */
export function defineSiteConfig(config: z.input<typeof siteConfigSchema>): SiteConfig {
  const result = siteConfigSchema.safeParse(config);
  if (!result.success) {
    throw new Error('Invalid site config:\n' + z.prettifyError(result.error));
  }
  return result.data;
}
