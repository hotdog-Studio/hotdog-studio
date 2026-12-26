// The environment variables that would change what a run means. Cypress reads any of its settings
// from CYPRESS_<name>, and lets that beat both cypress.config.ts and what the runner passes to it.

const PREFIX = 'CYPRESS_';
// Letters and digits only, in lower case: Cypress takes BASE_URL, base-url and baseUrl for one name.
const REFUSED = [
  'baseurl',
  'retries',
  'specpattern',
  'excludespecpattern',
  'testisolation',
  'expose',
];

/**
 * The names of the environment variables that Cypress would read as a setting this suite decides for
 * itself: where it runs (`baseUrl`), whether it retries (`retries`), which specs it runs
 * (`specPattern`, `excludeSpecPattern`), whether each test starts afresh (`testIsolation`), and what
 * a configuration hands its specs, which for the candidate's gates is the list of pages (`expose`).
 */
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
