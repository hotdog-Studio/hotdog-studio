import type { SiteMode } from './site-mode';

const LOCAL_BUILD = 'local build';
/** A release's number is its version, `MAJOR.MINOR.PATCH`. */
const VERSION = /^\d+\.\d+\.\d+$/;

/**
 * The footer's build stamp (spec §4.1): `v0.2.0 · abc1234` for a release, whose number is its
 * version, `Build #42 · abc1234` for any other number, either without its commit where there is
 * none, or `local build` without a build number. Jenkins can export empty variables, so values are
 * trimmed and a blank one counts as absent. Fixture builds always say `local build`, so the visual
 * baselines don't change with every CI build.
 */
export function formatBuildStamp(
  env: { BUILD_NUMBER?: string | undefined; GIT_COMMIT?: string | undefined },
  mode: SiteMode,
): string {
  const buildNumber = env.BUILD_NUMBER?.trim();
  if (mode === 'fixtures' || !buildNumber) return LOCAL_BUILD;
  const commit = env.GIT_COMMIT?.trim().slice(0, 7);
  const name = VERSION.test(buildNumber) ? `v${buildNumber}` : `Build #${buildNumber}`;
  return commit ? `${name} · ${commit}` : name;
}
