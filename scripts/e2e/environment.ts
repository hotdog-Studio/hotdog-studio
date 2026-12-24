// The environment variables that would change what a run means. Cypress reads any of its settings
// from CYPRESS_<name>, and lets that beat both cypress.config.ts and what the runner passes to it.

const PREFIX = 'CYPRESS_';
// Letters and digits only, in lower case: Cypress takes BASE_URL, base-url and baseUrl for one name.
const REFUSED = ['baseurl', 'retries'];

/** The names of the environment variables that Cypress would read as `baseUrl` or `retries`. */
export function settingsFromEnvironment(
  env: Readonly<Record<string, string | undefined>>,
): string[] {
  return Object.keys(env)
    .filter((name) => {
      if (!name.toUpperCase().startsWith(PREFIX)) return false;
      const setting = name
        .slice(PREFIX.length)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      return REFUSED.includes(setting);
    })
    .sort();
}
