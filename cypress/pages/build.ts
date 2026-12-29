// What the run's configuration read from the real build before the browser started: the pages of
// dist/ and the newest album. See cypress.candidate.config.ts.

// An empty list where none came, so that a test can fail for it rather than the spec not load.
export function routes(): string[] {
  return (Cypress.expose('routes') as string[] | undefined) ?? [];
}

// The address of the first product's page by name, as Lighthouse takes it.
export function firstProduct(): string {
  const first = routes()
    .filter((route) => /^\/products\/[^/]+$/.test(route))
    .sort()[0];
  if (first === undefined) throw new Error('The build has no product page');
  return first;
}

// The address of the album with the latest date.
export function newestAlbum(): string {
  return Cypress.expose('newestAlbum') as string;
}
