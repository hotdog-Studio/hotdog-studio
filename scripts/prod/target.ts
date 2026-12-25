// What `npm run test:prod` tests: a candidate that it starts, or a site that somebody else runs.

export type Target =
  | { readonly kind: 'local' } // the candidate, started here and published on this machine's own port
  | { readonly kind: 'network'; readonly network: string } // the candidate, started here on a Docker network that this process is on too
  | { readonly kind: 'url'; readonly url: string }; // a site that somebody else runs: nothing is started

/** On these, one container cannot find another by name. */
const DOCKERS_OWN_NETWORKS = ['bridge', 'host', 'none'];

/** The origin of `value`, which must be an address of a whole site. */
function siteAddress(value: string): string {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url === undefined || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
    throw new Error(`TARGET_URL is "${value}", which is not an http or https address`);
  }
  if (url.pathname !== '/' || url.search !== '' || url.hash !== '') {
    throw new Error(
      `TARGET_URL is "${value}": give the site's address with no path, as in ${url.origin}`,
    );
  }
  return url.origin;
}

export function readTarget(env: {
  TARGET_URL?: string | undefined;
  CANDIDATE_NETWORK?: string | undefined;
}): Target {
  // A CI server can export a variable empty, so a blank one counts as not set.
  const url = env.TARGET_URL?.trim() || undefined;
  const network = env.CANDIDATE_NETWORK?.trim() || undefined;
  if (url !== undefined && network !== undefined) {
    throw new Error(
      'Set TARGET_URL or CANDIDATE_NETWORK, not both: one tests a site that is already running, the other starts the candidate',
    );
  }
  if (url !== undefined) return { kind: 'url', url: siteAddress(url) };
  if (network === undefined) return { kind: 'local' };
  if (DOCKERS_OWN_NETWORKS.includes(network)) {
    throw new Error(
      `CANDIDATE_NETWORK is "${network}", one of Docker's own networks, where one container cannot find another by name. Name a network that was made with \`docker network create\``,
    );
  }
  return { kind: 'network', network };
}
