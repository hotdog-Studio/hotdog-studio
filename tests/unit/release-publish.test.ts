// How the GitHub release is sent (scripts/ci/release-publish.ts), with a GitHub of this file's own.
// No test here calls GitHub.
//
// No test's name may hold a sample of what the guard looks for: the names go into
// reports/junit/unit.xml, which is attached to the next release.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  ANSWER_MS,
  publishRelease,
  SUMMARY_ASSET,
  UPLOAD_MS,
} from '../../scripts/ci/release-publish';

const API = 'https://api.github.com/repos/hotdog-Studio/hotdog-studio';
const UPLOADS = 'https://uploads.github.com/repos/hotdog-Studio/hotdog-studio';
const PAGE = 'https://github.com/hotdog-Studio/hotdog-studio/releases/tag/v0.2.0';
const ARCHIVE = 'hotdog-studio-v0.2.0-test-reports.tar.gz';
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const TOKEN = 'made-up-token';
const UPLOAD = `POST ${UPLOADS}/releases/7/assets?name=${ARCHIVE}`;
const SUMMARY_UPLOAD = `POST ${UPLOADS}/releases/7/assets?name=summary.json`;

const SUMMARY = readFileSync('fixtures/quality/summary.json', 'utf8');
const FILES: Record<string, string> = {
  '.commits.txt': 'abc1234\tfeat: a new page\n',
  'reports/quality/summary.json': SUMMARY,
  'reports/junit/unit.xml': '<testsuites name="vitest tests" tests="707"/>',
  'reports/links.json': '{"linksChecked":249,"broken":[]}',
};
const ENV = {
  VERSION: '0.2.0',
  GIT_COMMIT: COMMIT,
  PREVIOUS_TAG: 'v0.1.0',
  GITHUB_TOKEN: TOKEN,
  JENKINS_URL: 'https://ci.example.invalid/',
  BUILD_URL: 'https://ci.example.invalid/job/a/1/',
};

interface Call {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: unknown;
}

/** What GitHub answers, by method and address; anything else is what a plain success gives. */
type Answers = Record<string, { status: number; body?: unknown } | Error>;

const release = (assets: { id: number; name: string }[] = []) => ({
  id: 7,
  html_url: PAGE,
  assets,
});

async function run(
  input: {
    env?: NodeJS.ProcessEnv;
    args?: string[];
    files?: Record<string, string | undefined>;
    answers?: Answers;
    pack?: (folder: string, files: readonly { name: string }[]) => Buffer;
  } = {},
) {
  const calls: Call[] = [];
  const log: string[] = [];
  const notes: string[] = [];
  const packed: { folder: string; names: string[] }[] = [];
  const files = { ...FILES, ...input.files };
  const answers: Answers = {
    [`GET ${API}/releases/tags/v0.2.0`]: { status: 404 },
    [`POST ${API}/releases`]: { status: 201, body: release() },
    ...input.answers,
  };
  const fake: typeof fetch = (address, init) => {
    const call: Call = {
      method: init?.method ?? 'GET',
      url: String(address),
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body,
    };
    calls.push(call);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const answer = answers[`${call.method} ${call.url}`] ?? { status: 200, body: release() };
    if (answer instanceof Error) return Promise.reject(answer);
    const text = answer.status === 204 ? null : JSON.stringify(answer.body ?? {});
    return Promise.resolve(new Response(text, { status: answer.status }));
  };
  const exit = await publishRelease({
    env: input.env ?? ENV,
    args: input.args ?? [],
    fetch: fake,
    readFile: (path) => {
      const content = files[path];
      return content === undefined ? undefined : Buffer.from(content);
    },
    list: (folder) =>
      Object.keys(files)
        .filter((file) => file.startsWith(`${folder}/`) && files[file] !== undefined)
        .map((file) => file.slice(folder.length + 1)),
    pack:
      input.pack ??
      ((folder, entries) => {
        packed.push({ folder, names: entries.map(({ name }) => name) });
        return Buffer.from('an archive');
      }),
    note: (page) => notes.push(page),
    log: (line) => log.push(line),
  });
  return { exit, calls, log, notes, packed };
}

const said = (log: readonly string[]) => log.join('\n');
const asked = (calls: readonly Call[]) => calls.map(({ method, url }) => `${method} ${url}`);
const sent = (call: Call | undefined): Record<string, unknown> =>
  JSON.parse(String(call?.body)) as Record<string, unknown>;

describe('a release that is not there yet', () => {
  it('is created for the tag, with its name and body, and the archive and the summary are attached', async () => {
    const { exit, calls, log, notes, packed } = await run();
    expect(exit).toBe(0);
    expect(asked(calls)).toEqual([
      `GET ${API}/releases/tags/v0.2.0`,
      `POST ${API}/releases`,
      UPLOAD,
      SUMMARY_UPLOAD,
    ]);
    const { body, ...fields } = sent(calls[1]);
    expect(fields).toEqual({
      tag_name: 'v0.2.0',
      target_commitish: COMMIT,
      name: 'hotdog.studio v0.2.0',
      draft: false,
      prerelease: false,
    });
    expect(body).toContain('- feat: a new page (abc1234)');
    expect(body).toContain(`attached (\`${ARCHIVE}\``);
    expect(calls[2]?.headers['content-type']).toBe('application/gzip');
    expect(Buffer.from(calls[2]?.body as Uint8Array).toString()).toBe('an archive');
    // The summary as the file has it, byte for byte, under the name that the README's badge asks for.
    expect(SUMMARY_ASSET).toBe('summary.json');
    expect(calls[3]?.headers['content-type']).toBe('application/json');
    expect(Buffer.from(calls[3]?.body as Uint8Array).toString()).toBe(SUMMARY);
    expect(packed).toEqual([
      {
        folder: 'hotdog-studio-v0.2.0-test-reports',
        names: ['README.txt', 'junit/unit.xml', 'links.json', 'quality/summary.json'],
      },
    ]);
    expect(notes).toEqual([PAGE]);
    expect(log.at(-1)).toBe(`GitHub release published: ${PAGE}`);
    expect(said(log)).toContain('not there, so not in the archive: reports/privacy.json');
  });

  it('is asked for with the token in a header, and the token in no address and no line', async () => {
    const { calls, log } = await run();
    for (const call of calls) {
      expect(call.headers['authorization']).toBe(`Bearer ${TOKEN}`);
      expect(call.headers['user-agent']).toBe('hotdog-studio-ci');
      expect(call.url).not.toContain(TOKEN);
    }
    expect(said(log)).not.toContain(TOKEN);
  });
});

describe('a release that is there', () => {
  it('gets its body and its two files replaced, so that running twice is safe', async () => {
    const old = release([
      { id: 40, name: 'another.txt' },
      { id: 41, name: ARCHIVE },
      { id: 42, name: SUMMARY_ASSET },
    ]);
    const { exit, calls } = await run({
      answers: {
        [`GET ${API}/releases/tags/v0.2.0`]: { status: 200, body: old },
        [`PATCH ${API}/releases/7`]: { status: 200, body: old },
        [`DELETE ${API}/releases/assets/41`]: { status: 204 },
        [`DELETE ${API}/releases/assets/42`]: { status: 204 },
      },
    });
    expect(exit).toBe(0);
    expect(asked(calls)).toEqual([
      `GET ${API}/releases/tags/v0.2.0`,
      `PATCH ${API}/releases/7`,
      `DELETE ${API}/releases/assets/41`,
      `DELETE ${API}/releases/assets/42`,
      UPLOAD,
      SUMMARY_UPLOAD,
    ]);
    expect(sent(calls[1])['name']).toBe('hotdog.studio v0.2.0');
  });
});

// The body is written before the archive goes up, and says that it is attached. Nothing runs the
// script again, so a body that is left saying so stays on the public page.
describe('an archive or a summary that cannot be attached', () => {
  const PATCH = `PATCH ${API}/releases/7`;
  const KEPT = 'The reports of this build are kept on the build server';
  // What an upload can come to. The time running out is thrown by `fetch` as a DOMException.
  const FAILURES = [
    ['a status of GitHub', { status: 502 }, 'answered 502'],
    ['a refusal', { status: 403 }, 'answered 403'],
    [
      'no answer in time',
      new DOMException('the upload took too long', 'TimeoutError'),
      'the upload took too long',
    ],
    [
      'an error that names the token',
      new TypeError(`"Bearer ${TOKEN}" is no header`),
      'Bearer ***',
    ],
  ] as const;

  it.each(FAILURES)(
    'has the body written again without it, after %s',
    async (_what, answer, why) => {
      const { exit, calls, log, notes } = await run({ answers: { [UPLOAD]: answer } });
      expect(asked(calls)).toEqual([
        `GET ${API}/releases/tags/v0.2.0`,
        `POST ${API}/releases`,
        UPLOAD,
        PATCH,
      ]);
      expect(Object.keys(sent(calls[3]))).toEqual(['body']);
      expect(sent(calls[3])['body']).toContain(KEPT);
      expect(sent(calls[3])['body']).not.toContain('attached');
      expect(sent(calls[3])['body']).toContain('- feat: a new page (abc1234)');
      expect([exit, notes]).toEqual([1, [PAGE]]);
      // Both uploads go to one address, and leave the release in two states: the line names the file.
      expect(log.at(-1)).toContain(`GitHub release FAILED: ${ARCHIVE} did not go up: `);
      expect(log.at(-1)).toContain(why);
      expect(said(log)).not.toContain(TOKEN);
    },
  );

  it.each(FAILURES)(
    'has the body written again when the summary does not go up, after %s',
    async (_what, answer, why) => {
      const { exit, calls, log, notes } = await run({ answers: { [SUMMARY_UPLOAD]: answer } });
      expect(asked(calls)).toEqual([
        `GET ${API}/releases/tags/v0.2.0`,
        `POST ${API}/releases`,
        UPLOAD,
        SUMMARY_UPLOAD,
        PATCH,
      ]);
      expect(Object.keys(sent(calls[4]))).toEqual(['body']);
      expect(sent(calls[4])['body']).toContain(KEPT);
      expect(sent(calls[4])['body']).not.toContain('attached');
      expect([exit, notes]).toEqual([1, [PAGE]]);
      expect(log.at(-1)).toContain('GitHub release FAILED: summary.json did not go up: ');
      expect(log.at(-1)).toContain(why);
      expect(said(log)).not.toContain(TOKEN);
    },
  );

  it.each([
    ['archive', ARCHIVE],
    ['summary', SUMMARY_ASSET],
  ])(
    'has the body written again where the %s of an earlier run cannot be taken off',
    async (_what, name) => {
      const old = release([{ id: 41, name }]);
      const { exit, calls } = await run({
        answers: {
          [`GET ${API}/releases/tags/v0.2.0`]: { status: 200, body: old },
          [PATCH]: { status: 200, body: old },
          [`DELETE ${API}/releases/assets/41`]: { status: 500 },
        },
      });
      expect(asked(calls)).toEqual([
        `GET ${API}/releases/tags/v0.2.0`,
        PATCH,
        `DELETE ${API}/releases/assets/41`,
        PATCH,
      ]);
      expect(sent(calls[3])['body']).toContain(KEPT);
      expect(exit).toBe(1);
    },
  );

  // Each request at its slowest, on the path that asks the most of GitHub. The Jenkinsfile's test
  // holds that sum against the time of the command that the script runs in.
  it('asks seven things at most, of which only the upload of the archive is given longer', async () => {
    const limits = vi.spyOn(AbortSignal, 'timeout');
    const old = release([
      { id: 41, name: ARCHIVE },
      { id: 42, name: SUMMARY_ASSET },
    ]);
    const { calls } = await run({
      answers: {
        [`GET ${API}/releases/tags/v0.2.0`]: { status: 200, body: old },
        [PATCH]: { status: 200, body: old },
        [SUMMARY_UPLOAD]: { status: 502 },
      },
    });
    const given = limits.mock.calls.map(([ms]) => ms);
    limits.mockRestore();
    expect(calls).toHaveLength(7);
    expect(calls[4] && `${calls[4].method} ${calls[4].url}`).toBe(UPLOAD);
    expect(given).toEqual(calls.map((_call, at) => (at === 4 ? UPLOAD_MS : ANSWER_MS)));
  });

  it('is said in the log where the body cannot be written again either, with the token nowhere', async () => {
    const { exit, log } = await run({
      answers: {
        [UPLOAD]: { status: 502 },
        [PATCH]: new TypeError(`"Bearer ${TOKEN}" is no header`),
      },
    });
    expect(exit).toBe(1);
    expect(said(log)).toContain('the body of the release still says that the reports are attached');
    expect(said(log)).not.toContain(TOKEN);
    expect(log.at(-1)).toContain('answered 502');
  });
});

describe('what is wrong here is found before GitHub is asked', () => {
  it.each([
    ['no version', { ...ENV, VERSION: '' }],
    ['a version with a v', { ...ENV, VERSION: 'v0.2.0' }],
    ['no commit', { ...ENV, GIT_COMMIT: '' }],
    ['a previous tag that is none', { ...ENV, PREVIOUS_TAG: '(none)' }],
  ])('%s is wrong use', async (_what, env) => {
    const { exit, calls, log } = await run({ env });
    expect([exit, calls.length, log.length]).toEqual([2, 0, 1]);
  });

  it('an argument is wrong use', async () => {
    const { exit, calls } = await run({ args: ['--draft'] });
    expect([exit, calls.length]).toEqual([2, 0]);
  });

  it('takes no previous tag for a first release', async () => {
    const { exit, calls } = await run({ env: { ...ENV, PREVIOUS_TAG: '' } });
    expect(exit).toBe(0);
    expect(sent(calls[1])['body']).not.toContain('Compare');
  });

  it('is skipped with no token, in one line', async () => {
    const { exit, calls, log } = await run({ env: { ...ENV, GITHUB_TOKEN: '' } });
    expect([exit, calls.length]).toEqual([3, 0]);
    expect(log).toEqual([expect.stringMatching(/^GitHub release SKIPPED: /)]);
  });

  it.each([
    ['no summary', { 'reports/quality/summary.json': undefined }],
    ['a summary that is none', { 'reports/quality/summary.json': '{"schemaVersion":1}' }],
    ['a summary that is no JSON', { 'reports/quality/summary.json': 'not JSON' }],
    [
      'the summary of another commit',
      { 'reports/quality/summary.json': SUMMARY.replaceAll('0123456789', '9876543210') },
    ],
    ['no commits file', { '.commits.txt': undefined }],
  ])('fails for %s', async (_what, files) => {
    const { exit, calls, log } = await run({ files });
    expect([exit, calls.length]).toEqual([1, 0]);
    expect(log.at(-1)).toMatch(/^GitHub release FAILED: /);
  });

  it('fails where the archive cannot be made', async () => {
    const { exit, calls, log } = await run({
      pack: () => {
        throw new Error('tar ended with 2');
      },
    });
    expect([exit, calls.length]).toEqual([1, 0]);
    expect(log.at(-1)).toBe('GitHub release FAILED: tar ended with 2');
  });
});

describe('the guard on what leaves', () => {
  // Made up, each of them. None may show in a line of the log.
  const LEAKS = ['10.0.0.1', 'host.example.ts.net', 'ci.example.invalid', '/home/someone'];

  it('keeps back the archive for a hit in a report, publishes the rest, and fails', async () => {
    const { exit, calls, log, notes, packed } = await run({
      files: {
        'reports/junit/unit.xml': `<system-out>${LEAKS[0]} and ${LEAKS[2]}</system-out>`,
        'reports/links.json': `{"at":"${LEAKS[3]}"}`,
      },
    });
    expect(exit).toBe(1);
    expect(packed).toEqual([]);
    expect(asked(calls)).toEqual([`GET ${API}/releases/tags/v0.2.0`, `POST ${API}/releases`]);
    expect(sent(calls[1])['body']).not.toContain('attached');
    expect(sent(calls[1])['body']).toContain('are kept on the build server');
    expect(said(log)).toContain(
      "reports/junit/unit.xml holds a private address and the CI server's host name",
    );
    expect(said(log)).toContain("reports/links.json holds a path with a user's name");
    for (const leak of LEAKS) expect(said(log)).not.toContain(leak);
    expect(log.at(-1)).toMatch(/^GitHub release FAILED: published without its reports: /);
    expect(notes).toEqual([PAGE]);
  });

  it('keeps back the archive for a picture in a report, and prints none of it', async () => {
    const data = '/9j/4AAQSkZJRgABAQAAAQ';
    const { exit, log, packed } = await run({
      files: {
        'reports/lighthouse/a.report.html': `<script>"data:image/jpeg;base64,${data}"</script>`,
      },
    });
    expect([exit, packed.length]).toEqual([1, 0]);
    expect(said(log)).toContain(
      'reports/lighthouse/a.report.html holds a picture: neither the archive nor the summary is attached',
    );
    expect(said(log)).not.toContain(data);
  });

  // The summary is sent by itself too, and is searched as every report is.
  it('keeps back both files for a hit in the summary itself, and fails', async () => {
    const summary = SUMMARY.replace('"ci": "Jenkins"', `"ci": "${LEAKS[1]}"`);
    expect(summary).not.toBe(SUMMARY);
    const { exit, calls, log, packed } = await run({
      files: { 'reports/quality/summary.json': summary },
    });
    expect([exit, packed.length]).toEqual([1, 0]);
    expect(asked(calls)).toEqual([`GET ${API}/releases/tags/v0.2.0`, `POST ${API}/releases`]);
    expect(said(log)).toContain('reports/quality/summary.json holds a tailnet name');
    expect(said(log)).not.toContain(LEAKS[1]);
  });

  it('takes both files of an earlier run off a release that it keeps this one from', async () => {
    const old = release([
      { id: 41, name: ARCHIVE },
      { id: 42, name: SUMMARY_ASSET },
    ]);
    const { exit, calls } = await run({
      files: { 'reports/links.json': `{"at":"${LEAKS[1]}"}` },
      answers: {
        [`GET ${API}/releases/tags/v0.2.0`]: { status: 200, body: old },
        [`PATCH ${API}/releases/7`]: { status: 200, body: old },
        [`DELETE ${API}/releases/assets/41`]: { status: 204 },
        [`DELETE ${API}/releases/assets/42`]: { status: 204 },
      },
    });
    expect(exit).toBe(1);
    expect(asked(calls)).toEqual([
      `GET ${API}/releases/tags/v0.2.0`,
      `PATCH ${API}/releases/7`,
      `DELETE ${API}/releases/assets/41`,
      `DELETE ${API}/releases/assets/42`,
    ]);
  });

  it('posts nothing for a hit in the body, and fails', async () => {
    const { exit, calls, log, notes } = await run({
      files: { '.commits.txt': `abc1234\tfix: stop asking ${LEAKS[1]}\n` },
    });
    expect([exit, calls.length, notes.length]).toEqual([1, 0, 0]);
    expect(log.at(-1)).toBe(
      'GitHub release FAILED: the text of the release holds a tailnet name, so nothing is posted',
    );
    for (const leak of LEAKS) expect(said(log)).not.toContain(leak);
  });

  // What the body's escaping would hide from the guard, and not from a reader. Made up, and by their
  // numbers in the names, for the reason at the top.
  const HIDDEN = [
    { sample: 'someone@jenkins', kind: "the CI server's host name" },
    { sample: '/home/_svc/x', kind: "a path with a user's name" },
  ];

  it.each([...HIDDEN.keys()])(
    'posts nothing for a subject that the body escapes, sample %i, and fails',
    async (at) => {
      const { sample = '', kind = '' } = HIDDEN[at] ?? {};
      const { exit, calls, log, notes } = await run({
        env: {
          ...ENV,
          JENKINS_URL: 'http://jenkins:8080/',
          BUILD_URL: 'http://jenkins:8080/job/a/1/',
        },
        files: { '.commits.txt': `abc1234\tfix: stop asking ${sample}\n` },
      });
      expect([exit, calls.length, notes.length]).toEqual([1, 0, 0]);
      expect(log.at(-1)).toBe(
        `GitHub release FAILED: the text of the release holds ${kind}, so nothing is posted`,
      );
      expect(said(log)).not.toContain(sample);
    },
  );
});

describe('a GitHub that says no', () => {
  const refusals = [401, 403, 404];

  it.each(refusals)('with %i before anything is written is a skip', async (status) => {
    const { exit, log, notes } = await run({
      answers: { [`POST ${API}/releases`]: { status } },
    });
    expect([exit, notes.length]).toEqual([3, 0]);
    expect(log.at(-1)).toMatch(new RegExp(`^GitHub release SKIPPED: .* answered ${status}`));
  });

  it('with 401 to the first question is a skip', async () => {
    const { exit, calls } = await run({
      answers: { [`GET ${API}/releases/tags/v0.2.0`]: { status: 401 } },
    });
    expect([exit, calls.length]).toEqual([3, 1]);
  });

  it.each(refusals)('with %i after the release is written is a failure', async (status) => {
    const { exit, log, notes } = await run({
      answers: { [`POST ${UPLOADS}/releases/7/assets?name=${ARCHIVE}`]: { status } },
    });
    expect(exit).toBe(1);
    // There is a release, so its page is told of.
    expect(notes).toEqual([PAGE]);
    expect(log.at(-1)).toMatch(new RegExp(`^GitHub release FAILED: .* answered ${status}`));
  });

  it('with another status is a failure, with what GitHub said on one line', async () => {
    const { exit, log } = await run({
      answers: {
        [`POST ${API}/releases`]: { status: 422, body: { message: 'Validation\nFailed' } },
      },
    });
    expect(exit).toBe(1);
    expect(log.at(-1)).toContain('answered 422');
    expect(log.at(-1)).toContain('Validation');
    expect(log.at(-1)).not.toContain('\n');
  });

  it('that cannot be reached is a failure, and the line says why', async () => {
    const { exit, log } = await run({
      answers: {
        [`GET ${API}/releases/tags/v0.2.0`]: new TypeError('fetch failed', {
          cause: new Error('the name does not resolve'),
        }),
      },
    });
    expect(exit).toBe(1);
    expect(log.at(-1)).toBe('GitHub release FAILED: fetch failed: the name does not resolve');
  });

  // A refusal of a header names its value.
  it('never has the token printed, whatever an error says', async () => {
    const { log } = await run({
      answers: {
        [`GET ${API}/releases/tags/v0.2.0`]: new TypeError(`"Bearer ${TOKEN}" is no header`),
      },
    });
    expect(said(log)).not.toContain(TOKEN);
    expect(log.at(-1)).toContain('***');
  });
});
