// What the link gate makes of the links that linkinator found: one entry for each address, with the
// pages that hold it (spec §8.6).
import { answered } from './link-waits';

/** One result of linkinator: an address, as one page links to it. */
export interface CheckedLink {
  readonly url: string;
  readonly status: number | undefined;
  readonly state: 'OK' | 'BROKEN' | 'SKIPPED';
  readonly parent: string | undefined;
  readonly why?: string | undefined; // why the gate gave up on it, where it did
}

interface Turned {
  readonly url: string;
  readonly status: number;
  readonly from: readonly string[];
}

export interface LinkReport {
  readonly linksChecked: number; // addresses, not links: one that many pages link to counts once
  readonly broken: readonly {
    url: string;
    status: number | undefined;
    why?: string | undefined;
    from: readonly string[];
  }[];
  readonly placeholders: readonly { url: string; from: readonly string[] }[];
  readonly turnedAway: readonly Turned[]; // asked, and answered as a program and not as a visitor
  readonly skipped: readonly string[]; // never asked
}

interface Address {
  checked: boolean;
  broken: boolean;
  status: number | undefined;
  why: string | undefined;
  readonly from: Set<string>;
}

/** linkinator reports a link once for every page that holds it: one entry for each address. */
function addressesOf(links: readonly CheckedLink[]): [string, Address][] {
  const addresses = new Map<string, Address>();
  for (const { url, status, state, parent, why } of links) {
    const address = addresses.get(url) ?? {
      checked: false,
      broken: false,
      status: undefined,
      why: undefined,
      from: new Set<string>(),
    };
    addresses.set(url, address);
    if (state !== 'SKIPPED') address.checked = true;
    if (state === 'BROKEN') address.broken = true;
    if (state !== 'OK') address.status = status;
    address.why ??= why;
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
    .map(([url, { status, why, from }]) => ({ url, status, why, from: [...from].sort() }));
  const unchecked = addresses.filter(([, { checked }]) => !checked);
  return {
    linksChecked: addresses.length - unchecked.length,
    broken: failed.filter(({ url }) => !allowed.has(url)),
    placeholders: failed
      .filter(({ url }) => allowed.has(url))
      .map(({ url, from }) => ({ url, from })),
    // linkinator marks a 999 and Cloudflare's challenge as skipped, as it does an address that it
    // never asked. Only the first two have an answer.
    turnedAway: unchecked.flatMap(([url, { status, from }]) =>
      status ? [{ url, status, from: [...from].sort() }] : [],
    ),
    skipped: unchecked.filter(([, { status }]) => !status).map(([url]) => url),
  };
}

const holders = (from: readonly string[]): string =>
  `(linked from ${from.length > 0 ? from.join(', ') : 'the sitemap'})`;

export function linkProblems({ linksChecked, broken }: LinkReport): string[] {
  if (linksChecked === 0) return ['checked no link'];
  return broken.map(
    ({ url, status, why, from }) => `${url} ${why ?? answered(status)} ${holders(from)}`,
  );
}

export function turnedAwayLines({ turnedAway }: LinkReport): string[] {
  return turnedAway.map(
    ({ url, status, from }) =>
      `TURNED AWAY, not counted as checked: ${url} ${answered(status)} ${holders(from)}`,
  );
}

export function linkLine({ linksChecked, broken, placeholders, turnedAway }: LinkReport): string {
  const allowed =
    placeholders.length > 0 ? `, ${placeholders.length} let through as a placeholder` : '';
  return `${'links'.padEnd(14)}${linksChecked} links checked, ${broken.length} broken, ${turnedAway.length} turned away${allowed}`;
}
