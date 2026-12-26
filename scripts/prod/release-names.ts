// The names of the release image: given once `npm run test:release` has passed on it, and not
// before, so that a run which stops anywhere leaves them where the last run that passed put them.
import type { DockerResult } from './candidate';

const said = (result: DockerResult): string => result.stderr.trim() || result.stdout.trim();

export async function giveReleaseNames(
  run: {
    untested: string; // the name `npm run image:release` built the image under
    names: readonly string[];
    passed: boolean;
    interrupted: boolean;
    deployedSite: boolean; // TARGET_URL: what was tested is no image of this machine
  },
  docker: (args: readonly string[]) => Promise<DockerResult>, // it never throws
): Promise<{ code: 0 | 1; line: string }> {
  const { untested, names } = run;
  // An interruption can come after the last check has passed.
  const passed = run.passed && !run.interrupted;
  if (run.deployedSite) {
    return {
      code: passed ? 0 : 1,
      line: 'No release name was given: TARGET_URL is set, so this tested a deployed site and no image of this machine',
    };
  }
  if (!passed) {
    const why = run.interrupted ? 'the run was interrupted' : 'the run did not pass';
    return {
      code: 1,
      line: `No release name was given. The image is still ${untested}, because ${why}`,
    };
  }

  const given: string[] = [];
  for (const name of names) {
    const tagged = await docker(['tag', untested, name]);
    if (tagged.code !== 0) {
      const others = given.length > 0 ? given.join(' and ') : 'no other name';
      return {
        code: 1,
        line: `Could not give ${untested} the name ${name}: ${said(tagged)}. It was given ${others}`,
      };
    }
    given.push(name);
  }
  const line = `The image passed, and is now ${given.join(' and ')}`;
  // The image keeps its other names, so this takes a name away and removes no layer.
  const taken = await docker(['image', 'rm', untested]);
  return taken.code === 0
    ? { code: 0, line }
    : { code: 1, line: `${line}. Could not take the name ${untested} off it: ${said(taken)}` };
}
