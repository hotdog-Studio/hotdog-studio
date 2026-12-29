// How a GitHub release is sent. Everything that can be wrong with what is here is checked first, and
// then GitHub is asked. A release is the notice of a version, which the git tag and the image are:
// nothing here takes anything back. A release that exists for the tag has its body and its two files,
// the archive and the quality summary, replaced, so that running this twice is safe.
import { parseQualitySummary, type QualitySummary } from '../../src/lib/quality-schema';
import site from '../../src/site.config';
import { collectReports, type ReportReader, type ReportFile } from './release-archive';
import { ciHosts, privateKinds } from './release-guard';
import { archiveName, parseCommits, releaseBody, releaseName } from './release-notes';

export const PUBLISHED = 0;
export const FAILED = 1;
export const WRONG_USE = 2;
export const SKIPPED = 3;

const SUMMARY = 'reports/quality/summary.json';
/** The summary as a file of its own on a release: the README's badge reads the latest one's. */
export const SUMMARY_ASSET = 'summary.json';
/** Made by the pipeline, because the container that this runs in has no git. */
const COMMITS = '.commits.txt';

const VERSION = /^\d+\.\d+\.\d+$/;
const COMMIT = /^[0-9a-f]{7,40}$/;
const TAG = /^v\d+\.\d+\.\d+$/;

// How long GitHub is given to answer, and to take the archive; the summary is a few kilobytes and is
// given the time of an answer. At worst, six answers and the archive's upload: eight minutes. That is
// within the time that the pipeline gives this script, so that a GitHub which hangs ends in a line of
// this script's own.
export const ANSWER_MS = 60_000;
export const UPLOAD_MS = 120_000;

export interface PublishDeps {
  readonly env: NodeJS.ProcessEnv;
  readonly args: readonly string[]; // of the command line, which takes none
  readonly fetch: typeof fetch;
  readonly readFile: ReportReader['read'];
  readonly list: ReportReader['list'];
  pack(folder: string, files: readonly ReportFile[]): Buffer; // the archive
  note(page: string): void; // the page of a release that was written
  log(line: string): void;
}

/** What a release is made from. */
interface Build {
  readonly version: string;
  readonly commit: string;
  readonly previousTag: string | undefined;
}

/** A file of a release. */
interface Attachment {
  readonly name: string;
  readonly type: string;
  readonly ms: number; // that its upload is given
  readonly content: Buffer | undefined; // undefined when the guard keeps it back
}

/** What is to be sent. */
interface Release {
  readonly tag: string;
  readonly fields: Record<string, unknown>;
  readonly files: readonly Attachment[]; // in the order that they go up
  readonly unattached: string; // the body where a file could not be attached
}

/** What GitHub says of a release. */
interface Written {
  readonly id: number;
  readonly html_url: string;
  readonly assets?: readonly { readonly id: number; readonly name: string }[];
}

/** GitHub said no to the token, or does not show it the repository. */
class Refused extends Error {}

function summaryOf(deps: PublishDeps): QualitySummary | undefined {
  try {
    return parseQualitySummary(JSON.parse(deps.readFile(SUMMARY)?.toString('utf8') ?? ''));
  } catch {
    return undefined;
  }
}

/** Reads, guards and packs. It throws for anything that keeps the release from being posted. */
function prepare(deps: PublishDeps, { version, commit, previousTag }: Build): Release {
  const summary = summaryOf(deps);
  if (!summary) throw new Error(`${SUMMARY} is not there, or is no summary`);
  if (summary.build.commit !== commit) {
    throw new Error(`${SUMMARY} is of another commit than GIT_COMMIT`);
  }
  const commits = deps.readFile(COMMITS);
  if (!commits) throw new Error(`${COMMITS} is not there`);

  const hosts = ciHosts(deps.env);
  const { files, missing } = collectReports(version, {
    read: deps.readFile,
    list: deps.list,
  });
  for (const path of missing) deps.log(`not there, so not in the archive: ${path}`);
  let held = false;
  for (const { source, content } of files) {
    const kinds = privateKinds(content.toString('utf8'), hosts);
    if (kinds.length === 0) continue;
    held = true;
    const found = kinds.join(' and ');
    deps.log(`${source} holds ${found}: neither the archive nor the summary is attached`);
  }

  const name = archiveName(version);
  const listed = parseCommits(commits.toString('utf8'));
  const facts = {
    repository: site.repository,
    version,
    previousTag,
    gates: summary.gates,
    commits: listed,
  };
  const body = releaseBody({ ...facts, archive: held ? undefined : name });
  const unattached = releaseBody({ ...facts, archive: undefined });
  // The subjects as they were written, too: the body escapes them, which a reader does not see and
  // the patterns do.
  const texts = [body, unattached, ...listed.map(({ subject }) => subject)];
  const inBody = privateKinds(texts.join('\n'), hosts);
  if (inBody.length > 0) {
    throw new Error(`the text of the release holds ${inBody.join(' and ')}, so nothing is posted`);
  }
  const tag = `v${version}`;
  const archive = held ? undefined : deps.pack(name.replace(/\.tar\.gz$/, ''), files);
  // The bytes that the guard has read, as the archive holds them.
  const summaryFile = held ? undefined : files.find(({ source }) => source === SUMMARY)?.content;
  return {
    tag,
    fields: {
      tag_name: tag,
      // The tag exists. Were it gone, GitHub would make one, and it is to be on this commit.
      target_commitish: commit,
      name: releaseName(version),
      body,
      draft: false,
      prerelease: false,
    },
    files: [
      { name, type: 'application/gzip', ms: UPLOAD_MS, content: archive },
      { name: SUMMARY_ASSET, type: 'application/json', ms: ANSWER_MS, content: summaryFile },
    ],
    unattached,
  };
}

interface Request {
  readonly method?: string;
  readonly body?: string | Uint8Array<ArrayBuffer>;
  readonly type?: string;
  readonly ms?: number;
  readonly mayBeMissing?: boolean; // a 404 is then an answer: undefined
}

/** One request of GitHub's REST API. The token is in a header and in no message. */
async function ask(
  deps: PublishDeps,
  url: string,
  { method = 'GET', body, type, ms = ANSWER_MS, mayBeMissing = false }: Request = {},
): Promise<Written | undefined> {
  const answer = await deps.fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${deps.env['GITHUB_TOKEN']?.trim()}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'hotdog-studio-ci',
      ...(type ? { 'Content-Type': type } : {}),
    },
    ...(body === undefined ? {} : { body }),
    signal: AbortSignal.timeout(ms),
  });
  if (mayBeMissing && answer.status === 404) return undefined;
  if (!answer.ok) {
    const what = `GitHub ${method} ${url.split('?')[0]} answered ${answer.status}`;
    if ([401, 403, 404].includes(answer.status)) throw new Refused(what);
    throw new Error(`${what}: ${(await answer.text()).slice(0, 300)}`);
  }
  return answer.status === 204 ? undefined : ((await answer.json()) as Written);
}

/**
 * Writes the body of a release once more, without its reports. It says in the log when it cannot:
 * the error that brought it here is the one that the script ends with.
 */
async function withdraw(deps: PublishDeps, url: string, body: string): Promise<void> {
  try {
    await ask(deps, url, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
      type: 'application/json',
    });
  } catch (error) {
    deps.log(`the body of the release still says that the reports are attached: ${why(error)}`);
  }
}

/** Writes the release and attaches its files. `written` is called once there is a release. */
async function send(
  deps: PublishDeps,
  { tag, fields, files, unattached }: Release,
  written: (page: string) => void,
): Promise<void> {
  const repository = new URL(site.repository).pathname.slice(1);
  const api = `https://api.github.com/repos/${repository}`;
  const existing = await ask(deps, `${api}/releases/tags/${tag}`, { mayBeMissing: true });
  const release = await ask(deps, existing ? `${api}/releases/${existing.id}` : `${api}/releases`, {
    method: existing ? 'PATCH' : 'POST',
    body: JSON.stringify(fields),
    type: 'application/json',
  });
  if (!release) throw new Error('GitHub gave no release back');
  written(release.html_url);

  const assets = `https://uploads.github.com/repos/${repository}/releases/${release.id}/assets`;
  try {
    // Every old file goes before a new one is sent: where an upload then fails, or the guard keeps
    // this run's files back, none of an earlier run is left beside it.
    for (const { name } of files) {
      const old = release.assets?.find((asset) => asset.name === name);
      if (old) await ask(deps, `${api}/releases/assets/${old.id}`, { method: 'DELETE' });
    }
    for (const { name, type, ms, content } of files) {
      if (!content) continue;
      const body = new Uint8Array(content);
      try {
        await ask(deps, `${assets}?name=${name}`, { method: 'POST', body, type, ms });
      } catch (error) {
        // Every upload is at one address in a message, so the file is named here.
        const said = `${name} did not go up: ${why(error)}`;
        throw error instanceof Refused ? new Refused(said) : new Error(said);
      }
    }
  } catch (error) {
    // The body is written, and says that the reports are attached. Nothing runs this again.
    if (files.some(({ content }) => content)) {
      await withdraw(deps, `${api}/releases/${release.id}`, unattached);
    }
    throw error;
  }
}

/** The message of an error, and of its cause: `fetch failed` says nothing without it. */
function why(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const { cause } = error;
  return cause instanceof Error ? `${error.message}: ${cause.message}` : error.message;
}

/** What is wrong with how this was called, or undefined. */
function wrongUse({ env, args }: PublishDeps): string | undefined {
  const { VERSION: version = '', GIT_COMMIT: commit = '', PREVIOUS_TAG: previous = '' } = env;
  if (args.length > 0) return 'it takes no argument';
  if (!VERSION.test(version)) return `VERSION is not MAJOR.MINOR.PATCH: "${version}"`;
  if (!COMMIT.test(commit)) return `GIT_COMMIT is not the hash of a commit: "${commit}"`;
  if (previous !== '' && !TAG.test(previous)) {
    return `PREVIOUS_TAG is neither empty nor v<major>.<minor>.<patch>: "${previous}"`;
  }
  return undefined;
}

/** Publishes the release of VERSION, says in one line how it ended, and gives the exit code. */
export async function publishRelease(deps: PublishDeps): Promise<number> {
  const token = deps.env['GITHUB_TOKEN']?.trim() ?? '';
  // Whatever an error says, the token is not printed: a refused header names its value.
  const log = (line: string): void =>
    deps.log((token ? line.replaceAll(token, '***') : line).replace(/\s*[\r\n]+\s*/g, ' '));

  const misuse = wrongUse(deps);
  if (misuse) {
    log(`github:release: ${misuse}`);
    return WRONG_USE;
  }
  if (!token) {
    log('GitHub release SKIPPED: there is no GITHUB_TOKEN');
    return SKIPPED;
  }

  let page: string | undefined;
  let held = false;
  try {
    const release = prepare(
      { ...deps, log },
      {
        version: deps.env['VERSION'] ?? '',
        commit: deps.env['GIT_COMMIT'] ?? '',
        previousTag: deps.env['PREVIOUS_TAG'] || undefined,
      },
    );
    held = release.files.every(({ content }) => !content);
    await send({ ...deps, log }, release, (written) => {
      page = written;
      deps.note(written);
    });
  } catch (error) {
    // A refusal before anything was written leaves GitHub as it was: a skip.
    if (error instanceof Refused && page === undefined && !held) {
      log(`GitHub release SKIPPED: ${why(error)}`);
      return SKIPPED;
    }
    log(`GitHub release FAILED: ${why(error)}`);
    return FAILED;
  }
  if (held) {
    log(`GitHub release FAILED: published without its reports: ${page}`);
    return FAILED;
  }
  log(`GitHub release published: ${page}`);
  return PUBLISHED;
}
