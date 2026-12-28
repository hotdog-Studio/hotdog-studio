// The parts of the summary that /quality draws, made from what each gate's report said, and the
// verdict on the run they came from.
import { QUALITY_GATES } from '../../src/lib/quality-gates';
import type { Gate, QualitySummary } from '../../src/lib/quality-schema';
import { buildIdentity } from '../image/tag';
import { MISSING, type GateResult } from './gates';

/** Every gate of the page, once and in the page's order. One with no result is missing. */
export function gatesOf(results: Readonly<Record<string, GateResult>>): Gate[] {
  return QUALITY_GATES.map(({ id, label }) => ({ id, label, ...(results[id] ?? MISSING) }));
}

export function buildOf(
  env: {
    BUILD_NUMBER?: string | undefined;
    GIT_COMMIT?: string | undefined;
    CI_NAME?: string | undefined;
    JENKINS_URL?: string | undefined;
  },
  repository: string,
  now: Date,
): QualitySummary['build'] {
  const { version, revision } = buildIdentity(env);
  return {
    number: version,
    commit: revision,
    // With no commit to link to, the repository.
    commitUrl: revision === 'unknown' ? repository : `${repository}/commit/${revision}`,
    builtAt: now.toISOString(),
    // A CI server can export a variable empty, so a blank one counts as absent.
    ci: env.CI_NAME?.trim() || (env.JENKINS_URL?.trim() ? 'Jenkins' : 'a local run'),
  };
}

/**
 * Case studies and side projects are built under one address, so the pages there are told apart by
 * the side projects that have a source file. No slug is in both: the build stops for one that is.
 */
export function splitSideProjectPages(
  pages: readonly string[],
  sideProjectIds: readonly string[],
): { caseStudies: string[]; sideProjects: string[] } {
  return {
    caseStudies: pages.filter((page) => !sideProjectIds.includes(page)),
    sideProjects: pages.filter((page) => sideProjectIds.includes(page)),
  };
}

export function contentOf(built: {
  products: readonly string[];
  caseStudies: readonly string[];
  sideProjects: readonly unknown[];
  albums: readonly { photos: readonly { altIsFallback: boolean }[] }[];
}): QualitySummary['content'] {
  const photos = built.albums.flatMap((album) => album.photos);
  return {
    products: built.products.length,
    caseStudies: built.caseStudies.length,
    sideProjects: built.sideProjects.length,
    albums: built.albums.length,
    photos: photos.length,
    photosWithAlt: photos.filter((photo) => !photo.altIsFallback).length,
  };
}

export const PLACEHOLDERS_ALLOWED = [
  'PLACEHOLDERS ALLOWED. The placeholder gate failed, and --allow-placeholders let the run carry on.',
  'The summary marks that gate as failed, and so does /quality in an image built from it.',
  'Such an image is for looking at. It is never one to deploy.',
];

/**
 * Whether the run passed: every gate did, or, with the flag, every gate but the placeholder one,
 * which ran and failed. A gate of the page that the list leaves out is one that did not run.
 */
export function verdict(
  gates: readonly Gate[],
  allowPlaceholders: boolean,
): { code: 0 | 1; placeholdersAllowed: boolean; lines: string[] } {
  const leftOut = QUALITY_GATES.filter(({ id }) => !gates.some((gate) => gate.id === id));
  const wrong = [
    ...gates.filter((gate) => gate.status !== 'passed'),
    ...leftOut.map(({ id }) => ({ id, status: 'missing' as const })),
  ];
  const [first, second] = wrong;
  if (
    allowPlaceholders &&
    first?.id === 'placeholders' &&
    first.status === 'failed' &&
    second === undefined
  ) {
    return { code: 0, placeholdersAllowed: true, lines: PLACEHOLDERS_ALLOWED };
  }
  return {
    code: wrong.length === 0 ? 0 : 1,
    placeholdersAllowed: false,
    lines: wrong.map(({ id, status }) =>
      status === 'missing' ? `${id}: no report, so the gate did not run` : `${id}: failed`,
    ),
  };
}
