// What the link gate makes of the links that linkinator found: one entry for each address, with every
// page that holds it (spec §8.6).

/** One result of linkinator: an address, as one page links to it. */
export interface CheckedLink {
  readonly url: string;
  readonly status: number | undefined;
  readonly state: 'OK' | 'BROKEN' | 'SKIPPED';
  readonly parent: string | undefined;
}

export interface LinkReport {
  readonly linksChecked: number; // addresses asked for: one that many pages link to is asked for once
  readonly broken: readonly { url: string; status: number | undefined; from: readonly string[] }[];
  readonly placeholders: readonly { url: string; from: readonly string[] }[];
  readonly skipped: readonly string[];
}

interface Address {
  asked: boolean;
  broken: boolean;
  status: number | undefined;
  readonly from: Set<string>;
}

/** linkinator reports a link once for every page that holds it: one entry for each address. */
function addressesOf(links: readonly CheckedLink[]): [string, Address][] {
  const addresses = new Map<string, Address>();
  for (const { url, status, state, parent } of links) {
    const address = addresses.get(url) ?? {
      asked: false,
      broken: false,
      status: undefined,
      from: new Set<string>(),
    };
    addresses.set(url, address);
    if (state !== 'SKIPPED') address.asked = true;
    if (state === 'BROKEN') {
      address.broken = true;
      address.status = status;
    }
    // A broken page is read for links like any other, so it can be given as its own parent.
    if (parent !== undefined && parent !== url) address.from.add(parent);
  }
  // In order, so that two runs over one build write the same report.
  return [...addresses].sort(([one], [other]) => (one < other ? -1 : 1));
}

export function linkReport(
  links: readonly CheckedLink[],
  options: { candidate: string; missing: readonly string[]; allowPlaceholders: boolean },
): LinkReport {
  const { candidate, missing, allowPlaceholders } = options;
  // Only the files the placeholder rule names, and only on the candidate.
  const allowed = new Set(allowPlaceholders ? missing.map((path) => `${candidate}${path}`) : []);
  const addresses = addressesOf(links);
  const failed = addresses
    .filter(([, { broken }]) => broken)
    .map(([url, { status, from }]) => ({ url, status, from: [...from].sort() }));
  return {
    linksChecked: addresses.filter(([, { asked }]) => asked).length,
    broken: failed.filter(({ url }) => !allowed.has(url)),
    placeholders: failed
      .filter(({ url }) => allowed.has(url))
      .map(({ url, from }) => ({ url, from })),
    skipped: addresses.filter(([, { asked }]) => !asked).map(([url]) => url),
  };
}

export function linkProblems({ linksChecked, broken }: LinkReport): string[] {
  if (linksChecked === 0) return ['checked no link'];
  return broken.map(({ url, status, from }) => {
    // A status of 0 is a request that no server answered.
    const answer = status ? `answered ${status}` : 'did not answer';
    const holders = from.length > 0 ? from.join(', ') : 'the sitemap';
    return `${url} ${answer} (linked from ${holders})`;
  });
}

export function linkLine({ linksChecked, broken, placeholders }: LinkReport): string {
  const allowed =
    placeholders.length > 0 ? `, ${placeholders.length} let through as a placeholder` : '';
  return `${'links'.padEnd(14)}${linksChecked} links checked, ${broken.length} broken${allowed}`;
}
