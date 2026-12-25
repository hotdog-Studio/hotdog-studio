/** Drafts appear only under `astro dev` (spec §3.1). Every build leaves them out. */
export function isVisible(draft: boolean, isDev: boolean): boolean {
  return !draft || isDev;
}
