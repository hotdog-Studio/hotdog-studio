import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { verifySteps } from '../../scripts/verify/steps';

/** What the file does, without what it says: every line that is not a comment. */
const code = readFileSync('Jenkinsfile', 'utf8')
  .split(/\r?\n/)
  .filter((line) => !line.trim().startsWith('//'))
  .join('\n');
const stages = code.split(/\bstage\('/).slice(1);

describe('the Jenkinsfile draft', () => {
  it('runs the steps of verify, in order, each inside the container of its build', () => {
    const scripts = [...code.matchAll(/inCi\(ci, \d+, 'npm run ([\w:]+)'\)/g)].map(
      (found) => found[1],
    );
    expect(scripts).toEqual(verifySteps({ allowPlaceholders: false }).map(({ script }) => script));
  });

  it('never lets a placeholder through', () => {
    expect(code).not.toContain('--allow-placeholders');
  });

  it('never runs astro build on its own, and leaves NODE_ENV alone', () => {
    expect(code).not.toMatch(/astro build|NODE_ENV/);
  });

  it('gives every stage a timeout', () => {
    expect(code).toMatch(/def inCi\([^)]*\) \{\s*timeout\(/);
    expect(stages.length).toBeGreaterThan(15);
    expect(
      stages
        .filter((stage) => !/\b(inCi|timeout)\(/.test(stage))
        .map((stage) => stage.split("'")[0]),
    ).toEqual([]);
  });

  it('builds from a clean workspace, and never a pull request from a fork', () => {
    expect(code.indexOf('deleteDir()')).toBeGreaterThan(-1);
    expect(code.indexOf('deleteDir()')).toBeLessThan(code.indexOf('checkout(scm)'));
    expect(code).toMatch(/if \(env\.CHANGE_FORK\) \{\s*error /);
  });

  it('polls, runs main every night, and pushes or deploys only when a parameter that is off by default says so', () => {
    expect(code).toMatch(/pollSCM\('[^']+'\)/);
    expect(code).toMatch(/env\.BRANCH_NAME == 'main' \? \[cron\('[^']+'\)\] : \[\]/);
    expect(
      [...code.matchAll(/booleanParam\(name: '(\w+)', defaultValue: (\w+)/g)].map(
        ([, name, value]) => [name, value],
      ),
    ).toEqual([
      ['PUSH', 'false'],
      ['DEPLOY', 'false'],
    ]);
    expect(code).toMatch(/if \(!params\.PUSH\)[\s\S]+else if \(!main\)[\s\S]+docker push/);
    expect(code).toMatch(
      /if \(!params\.DEPLOY\)[\s\S]+else if \(!main\)[\s\S]+docker compose -f deploy\/docker-compose\.yml up -d/,
    );
  });

  it('names no address but the registry on the machine itself, which the environment can replace', () => {
    expect(code.match(/\d+\.\d+\.\d+\.\d+(:\d+)?/g)).toEqual(['127.0.0.1:5000']);
    expect(code).toContain("env.HOTDOG_STUDIO_REGISTRY ?: '127.0.0.1:5000'");
    expect(code).not.toContain('://');
  });

  it('publishes the JUnit files, archives the reports, and removes only what is on the network of its own build', () => {
    expect(code).toContain("junit testResults: 'reports/junit/*.xml'");
    expect(code).toContain("archiveArtifacts artifacts: 'reports/**'");
    expect(code).toContain(
      'docker ps --all --quiet --filter network="$CI_RUN" | xargs -r docker rm --force --volumes',
    );
    expect(code).not.toMatch(/--filter name=|prune/);
  });

  it('copies the checkout in by way of a file, so that a tar which fails stops the build', () => {
    expect(code).not.toMatch(/\btar\b[^\n]*\|/);
    expect(code).toMatch(/set -e\s+archive=\$\(mktemp\)\s+trap 'rm -f "\$archive"' EXIT/);
    expect(code).toMatch(
      /tar -c --exclude=\.\/\.git -f "\$archive" \.\s+docker cp - "\$CI_RUN":\/work < "\$archive"/,
    );
  });

  it('looks three times for what a stopped stage left on the network of its build', () => {
    expect(code).toMatch(
      /for pass in 1 2 3; do\s+docker ps --all --quiet --filter network="\$CI_RUN" \| xargs -r docker rm --force --volumes \|\| true\s+sleep 1\s+done/,
    );
  });

  it("takes the names that only this build gives off its images: the candidate's and the untested one always, and a branch's release name", () => {
    const removed = [...code.matchAll(/^\s*(.*docker image rm "hotdog-studio:.*)$/gm)];
    expect(removed.map(([, line]) => line)).toEqual([
      'docker image rm "hotdog-studio:$NUMBER-candidate" || true',
      'docker image rm "hotdog-studio:$NUMBER-untested" || true',
      '[ "$KEEP" = yes ] || docker image rm "hotdog-studio:$NUMBER" || true',
    ]);
  });
});
