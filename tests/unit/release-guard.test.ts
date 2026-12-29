// What must not leave the building (scripts/ci/release-guard.ts). Every value here is made up.
//
// No test's name may hold one of these values: the names go into reports/junit/unit.xml, which is
// attached to the next release, and the guard would then hold it back.
import { ReportGenerator } from 'lighthouse/report/generator/report-generator.js';
import { describe, expect, it } from 'vitest';
import { ciHosts, privateKinds } from '../../scripts/ci/release-guard';

const TAILNET = 'a tailnet name';
const ADDRESS = 'a private address';
const HOST = "the CI server's host name";
const PATH = "a path with a user's name";
const PICTURE = 'a picture';

const found = (text: string, hosts: readonly string[] = []) => privateKinds(text, hosts);
/** Each sample under a number, so that a failure says which and the name says nothing of it. */
const numbered = (samples: readonly string[]) =>
  samples.map((sample, at) => [at + 1, sample] as const);

describe('a name on a tailnet', () => {
  it.each(
    numbered(['host.example.ts.net', 'https://a.b.TS.NET:8443/x', 'see host.example.ts.net.']),
  )('is found: sample %i', (_at, sample) => expect(found(sample)).toEqual([TAILNET]));

  it.each(numbered(['example.ts.network', 'charts.net', 'main.ts, net']))(
    'is not taken for one: sample %i',
    (_at, sample) => expect(found(sample)).toEqual([]),
  );
});

describe('a private address', () => {
  it.each(
    numbered([
      '10.0.0.1',
      'at 10.255.255.255:5000',
      '172.16.0.1',
      '172.31.9.9',
      '192.168.1.1.',
      '100.64.0.1',
      '100.127.200.3',
      '::ffff:172.18.0.2 - - "GET /"',
      '"log":"started\\n172.18.0.2"',
    ]),
  )('is found: sample %i', (_at, sample) => expect(found(sample)).toEqual([ADDRESS]));

  // Addresses of the machine itself and of others, version numbers, and a report's own numbers.
  it.each(
    numbered([
      '127.0.0.1:8080',
      '172.15.0.1 172.32.0.1 192.169.0.1 100.63.0.1 100.128.0.1 11.0.0.1',
      'version 10.2.1, and 192.168',
      'Chrome/110.0.0.0 Safari/537.36',
      '210.0.0.1 and 10.0.0.1234 and 1.10.0.0.1 and 10.0.0.1.5',
      'Windows NT 10.0; Win64; x64',
      '"numericValue": 10.173999999999999',
      'M10.5 12.75l-.5.5.25.125',
    ]),
  )('is not taken for one: sample %i', (_at, sample) => expect(found(sample)).toEqual([]));
});

describe("a path with a user's name", () => {
  it.each(
    numbered([
      'C:\\Users\\someone\\project',
      '"c:\\\\users\\\\someone"',
      'file:///C:/Users/someone/x.html',
      'at /home/someone/project/a.ts:3',
      '"/Users/someone/project"',
      'file:///home/someone/x',
      'cd /c/Users/someone',
      'cd /mnt/c/Users/someone',
    ]),
  )('is found: sample %i', (_at, sample) => expect(found(sample)).toEqual([PATH]));

  it.each(
    numbered([
      'https://example.com/home/page',
      'https://api.example.com/users/1',
      'iVBORw0KGgoAAAANSUhEUgA/home/AAAB',
      'C:\\Users\\… and /home/…',
      'Users do not expect a page to refresh',
      '/work/reports and /root/.cache',
    ]),
  )('is not taken for one: sample %i', (_at, sample) => expect(found(sample)).toEqual([]));
});

describe("the CI server's host name", () => {
  const env = {
    JENKINS_URL: 'https://ci.example.invalid:8443/',
    BUILD_URL: 'https://ci.example.invalid:8443/job/a/1/',
  };

  it('is read from the two addresses, once', () => {
    expect(ciHosts(env)).toEqual(['ci.example.invalid']);
    expect(ciHosts({ ...env, BUILD_URL: 'http://Other-Box:8080/job/a/1/' })).toEqual([
      'ci.example.invalid',
      'other-box',
    ]);
  });

  it('is nothing where there is no address, or where it is the machine itself', () => {
    expect(ciHosts({})).toEqual([]);
    expect(ciHosts({ JENKINS_URL: '', BUILD_URL: 'not an address' })).toEqual([]);
    expect(
      ciHosts({ JENKINS_URL: 'http://127.0.0.1:8080/', BUILD_URL: 'http://localhost/' }),
    ).toEqual([]);
  });

  it('is found however it is spelt, and alone', () => {
    const hosts = ciHosts(env);
    expect(found('posted by CI.Example.invalid today', hosts)).toEqual([HOST]);
    expect(found('mail@ci.example.invalid', hosts)).toEqual([HOST]);
    expect(found('notci.example.invalid-x', hosts)).toEqual([]);
  });

  // A name of one word can be an ordinary word: the site says "Jenkins", and so does its summary.
  it('of one word is found only where it is written as a host', () => {
    const hosts = ['jenkins'];
    expect(found('"ci": "Jenkins", as Jenkins said', hosts)).toEqual([]);
    expect(found('http://jenkins/job/a', hosts)).toEqual([HOST]);
    expect(found('jenkins:8080', hosts)).toEqual([HOST]);
    expect(found('someone@jenkins', hosts)).toEqual([HOST]);
    expect(found('https://jenkins.io/doc', hosts)).toEqual([]);
  });
});

// A raster picture as data: a report of Lighthouse holds pictures of the page that it measured, and
// the pages that it measures show the owner's photos.
describe('a picture', () => {
  it.each(
    numbered([
      '<img src="data:image/jpeg;base64,/9j/4AAQSkZJRg">',
      '"data":"data:image/webp;base64,UklGRh4AAABXRUJQ"',
      'data:image/png;base64,iVBORw0KGgo',
      'data:image/jpg;base64,/9j/4AAQ',
      'data:image/avif;base64,AAAAHGZ0eXA',
      'DATA:IMAGE/GIF;BASE64,R0lGODlh',
      'url(data:image/png;charset=utf-8;base64,iVBORw0KGgo)',
      // As some writers of JSON put a slash.
      '"data:image\\/jpeg;base64,\\/9j\\/4AAQ"',
      '"fullPageScreenshot":{"screenshot":{"data":"x","width":412}}',
      '"fullPageScreenshot": {\n  "nodes": {}\n}',
    ]),
  )('is found: sample %i', (_at, sample) => expect(found(sample)).toEqual([PICTURE]));

  it.each(
    numbered([
      '<link rel="icon" href=\'data:image/svg+xml;utf8,<svg></svg>\'>',
      'data:image/svg+xml;base64,PHN2ZyB4bWxucz0i',
      'var a="data:image/jpeg;base64,";',
      'if (url.startsWith("data:image/")) return;',
      'a data:image/png, written as base64',
      'o.fullPageScreenshot={screenshot:o}',
      '"fullPageScreenshot":null',
      '"fullPageScreenshot": {}',
      '"disableFullPageScreenshot":true',
    ]),
  )('is not taken for one: sample %i', (_at, sample) => expect(found(sample)).toEqual([]));
});

// What the report of a run is made of besides its results: the page that the installed Lighthouse
// writes them into. A guard that took something of it for a picture would keep back every report.
describe("the page of Lighthouse's HTML report", () => {
  type Lhr = Parameters<typeof ReportGenerator.generateReportHtml>[0];
  const written = (results: object): string => ReportGenerator.generateReportHtml(results as Lhr);
  const settings = { disableFullPageScreenshot: true };

  it('holds drawings and the start of an address of its own, which are no picture of a page', () => {
    const html = written({ configSettings: settings });
    // Its icons are SVG, and its renderer puts the start of a JPEG's address before a thumbnail.
    expect(html).toContain('data:image/svg+xml');
    expect(html).toContain('"data:image/jpeg;base64,"');
    expect(found(html)).toEqual([]);
  });

  const picture = 'data:image/jpeg;base64,/9j/4AAQSkZJRg';
  const pictured = [
    { fullPageScreenshot: { screenshot: { data: picture, width: 412, height: 823 } } },
    { audits: { 'final-screenshot': { details: { type: 'screenshot', data: picture } } } },
    { audits: { 'screenshot-thumbnails': { details: { items: [{ data: picture }] } } } },
  ];

  it.each([...pictured.keys()])('is found with a picture in its results: sample %i', (at) => {
    expect(found(written({ configSettings: settings, ...pictured[at] }))).toEqual([PICTURE]);
  });
});

describe('a text with more than one kind', () => {
  it('names each kind once', () => {
    const text = '10.0.0.1 10.0.0.2 host.example.ts.net /home/someone';
    expect(found(text)).toEqual([TAILNET, ADDRESS, PATH]);
  });
});
