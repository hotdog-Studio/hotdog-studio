// `npm run image:release` (spec §10.1): the candidate that was tested, with the summary of the run
// that tested it. It builds nothing from a run that did not pass.
import { spawnSync, type SpawnSyncOptions } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parseQualitySummary, type QualitySummary } from '../../src/lib/quality-schema';
import { verdict } from '../quality/summarise';
import { buildIdentity, candidateImage, releaseBuildArgs, releaseTags, untestedImage } from './tag';

/** The build's whole context, and the one file that may be in it. */
const CONTEXT = 'reports/quality';
const NAME = 'summary.json';
const SUMMARY = `${CONTEXT}/${NAME}`;

/** The summary in the file, or `undefined` for one that /quality cannot read. */
function summaryIn(file: string): QualitySummary | undefined {
  try {
    return parseQualitySummary(JSON.parse(readFileSync(file, 'utf8')));
  } catch {
    return undefined;
  }
}

function docker(args: readonly string[], stdio: SpawnSyncOptions['stdio']): number {
  const { status, error } = spawnSync('docker', [...args], { stdio });
  // Without this, a machine with no `docker` command would fail with no word of why.
  if (error) throw new Error(`Docker did not start: ${error.message}`);
  return status ?? 1;
}

function run(): number {
  const options = process.argv.slice(2);
  if (options.some((option) => option !== '--allow-placeholders')) {
    throw new Error('Usage: npm run image:release [-- --allow-placeholders]');
  }
  const allowPlaceholders = options.includes('--allow-placeholders');

  if (!existsSync(SUMMARY)) {
    throw new Error(`${SUMMARY} is not there. Run \`npm run quality:summary\` first`);
  }
  const summary = summaryIn(SUMMARY);
  if (!summary) throw new Error(`${SUMMARY} is not a summary that /quality can read`);
  const { version } = buildIdentity(process.env);
  if (summary.build.number !== version) {
    throw new Error(
      `${SUMMARY} is of build ${summary.build.number} and this is build ${version}. Run \`npm run quality:summary\` again`,
    );
  }
  const others = readdirSync(CONTEXT).filter((file) => file !== NAME);
  if (others.length > 0) {
    throw new Error(`${CONTEXT}/ holds more than the summary: ${others.join(', ')}`);
  }
  const { code, lines } = verdict(summary.gates, allowPlaceholders);
  if (code !== 0) {
    for (const line of lines) console.error(line);
    throw new Error('No release image is built from a run that did not pass');
  }
  // Asked first, because a build that does not find its base on the machine looks for it in a
  // registry, and the candidate is in none.
  const candidate = candidateImage(process.env);
  if (docker(['image', 'inspect', candidate], 'ignore') !== 0) {
    throw new Error(`${candidate} is not on this machine. Run \`npm run image:candidate\` first`);
  }

  // Only the lines that say what --allow-placeholders let through are left by now.
  for (const line of lines) console.log(line);
  const status = docker(releaseBuildArgs(process.env, allowPlaceholders), 'inherit');
  if (status === 0) {
    const names = releaseTags(process.env, allowPlaceholders).join(' and ');
    console.log(
      `Built ${untestedImage(process.env, allowPlaceholders)}. \`npm run test:release\` names it ${names} when it passes`,
    );
  }
  return status;
}

try {
  process.exitCode = run();
} catch (error) {
  // The message says what to change. A stack would only bury it.
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
