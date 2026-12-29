// The guard on what leaves the building: every text of a GitHub release is searched, before it is
// sent, for what must not be public. It says which kind of thing it found and never what, so that a
// log holds none of it.

const OCTET = '(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)';
/**
 * An address of 10/8, 172.16/12, 192.168/16 or 100.64/10: four numbers with dots, and no digit or
 * dot on either side, so that a version number, or a number out of a report, is not taken for one.
 * 127.0.0.1 is in none of them.
 */
const ADDRESS = new RegExp(
  '(?<![\\d.])' +
    `(?:10\\.${OCTET}|172\\.(?:1[6-9]|2\\d|3[01])|192\\.168|100\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7]))` +
    `\\.${OCTET}\\.${OCTET}(?!\\.?\\d)`,
);

const TAILNET = /\.ts\.net(?![A-Za-z0-9-])/i;

/** `C:\Users\<name>`, with either slash, and doubled as JSON writes it. */
const WINDOWS_HOME = /[A-Za-z]:(?:\\+|\/)Users(?:\\+|\/)\w/i;
/**
 * `/home/<name>` and `/Users/<name>`, also as a shell of Windows writes a drive before them. Not
 * after a letter or a digit: that is a page of a web address, or the inside of a base64 picture.
 */
const UNIX_HOME = /(?<![A-Za-z0-9+])(?:(?:\/mnt)?\/[a-z])?\/(?:home|Users)\/\w/;

/**
 * A raster picture as data, with something after the comma: a report of Lighthouse can hold pictures
 * of the page that it measured, and the pages show the owner's photos. With nothing after the comma
 * it is no picture: the report's own renderer writes the start of such an address. A drawing in SVG
 * is what the report's own icons are. A slash can stand with a backslash before it, as in JSON.
 */
const RASTER =
  /data:image\\*\/(?:jpe?g|png|webp|avif|gif)(?:;[\w.+=-]+)*;base64,(?:[A-Za-z0-9+/]|\\+\/)/i;
/** The full-page picture among the results of such a report, where there is anything in it. */
const FULL_PAGE = /"fullPageScreenshot"\s*:\s*\{(?!\s*\})/;

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Where a host name shows. A name of one word, such as `jenkins`, can be an ordinary word, so it
 * counts only where it is written as a host: after `//` or `@`, or before a port.
 */
function hostPattern(host: string): RegExp {
  const name = escaped(host);
  if (/[.:]/.test(host)) return new RegExp(`(?<![A-Za-z0-9-])${name}(?![A-Za-z0-9-])`, 'i');
  const end = '(?![A-Za-z0-9.-])';
  return new RegExp(`(?://|@)${name}${end}|(?<![A-Za-z0-9.-])${name}:\\d`, 'i');
}

/** The host names of the CI server, from the two addresses it gives a build. */
export function ciHosts(env: NodeJS.ProcessEnv): string[] {
  const hosts = [env['JENKINS_URL'], env['BUILD_URL']].map((address) => {
    try {
      return new URL(address ?? '').hostname;
    } catch {
      return '';
    }
  });
  // The machine itself names nobody's.
  const nobody = ['', 'localhost', '127.0.0.1'];
  return [...new Set(hosts)].filter((host) => !nobody.includes(host));
}

/** The kinds of thing in `text` that must not be public, or none. */
export function privateKinds(text: string, hosts: readonly string[]): string[] {
  const kinds: readonly (readonly [string, boolean])[] = [
    ['a tailnet name', TAILNET.test(text)],
    ['a private address', ADDRESS.test(text)],
    ["the CI server's host name", hosts.some((host) => hostPattern(host).test(text))],
    ["a path with a user's name", WINDOWS_HOME.test(text) || UNIX_HOME.test(text)],
    ['a picture', RASTER.test(text) || FULL_PAGE.test(text)],
  ];
  return kinds.filter(([, there]) => there).map(([kind]) => kind);
}
