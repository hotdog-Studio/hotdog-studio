import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { verifySteps } from '../../scripts/verify/steps';

/** What the file does, without what it says: every line that is not a comment. */
const code = readFileSync('Jenkinsfile', 'utf8')
  .split(/\r?\n/)
  .filter((line) => !line.trim().startsWith('//'))
  .join('\n');
const stages = code.split(/\bstage\('/).slice(1);
const nameOf = (text: string): string => text.split("'")[0] ?? '';
/** One stage, from its name to the next stage. */
const stage = (name: string): string => stages.find((text) => nameOf(text) === name) ?? '';
const notify = code.slice(code.indexOf('def notifyNtfy()'), code.indexOf('\nnode {'));

/** That each part is there, and each after the one before it. */
function inOrder(text: string, ...parts: string[]): void {
  const places = parts.map((part) => text.indexOf(part));
  expect(places.filter((place) => place < 0)).toEqual([]);
  expect(places).toEqual([...places].sort((a, b) => a - b));
}

describe('the Jenkinsfile', () => {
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
    expect(stages.filter((text) => !/\b(inCi|timeout)\(/.test(text)).map(nameOf)).toEqual([]);
  });

  // The machine has four slow cores and does other things too.
  it('gives each stage the minutes that it may need', () => {
    const minutes = stages.map((text) => [
      nameOf(text),
      Number(/\b(?:inCi\(ci, |timeout\(time: )(\d+)/.exec(text)?.[1]),
    ]);
    expect(Object.fromEntries(minutes)).toEqual({
      Checkout: 5,
      Version: 5,
      'CI image': 45,
      Install: 30,
      Lint: 20,
      'Unit tests': 20,
      'Fixture build': 20,
      'Browser tests': 75,
      'Visual regression': 45,
      'Real build': 120,
      'Candidate image': 20,
      'Gates against the candidate': 60,
      Placeholders: 5,
      'Quality summary': 5,
      'Release image': 15,
      'Release test': 15,
      Release: 30,
      'Reports and clean-up': 10,
    });
  });

  it('builds from a clean workspace, and never a pull request from a fork', () => {
    expect(code.indexOf('deleteDir()')).toBeGreaterThan(-1);
    expect(code.indexOf('deleteDir()')).toBeLessThan(code.indexOf('checkout(scm)'));
    expect(code).toMatch(/if \(env\.CHANGE_FORK\) \{\s*error /);
  });

  it('has no parameter, and starts nothing on the build machine', () => {
    expect(code).not.toMatch(/\bparameters\(|booleanParam|\bparams\./);
    expect(code).not.toMatch(/docker compose|PROXY_NETWORK|stage\('(Push|Deploy)'\)/);
  });

  it('polls nothing, and runs main alone once a week', () => {
    expect(code).not.toContain('pollSCM');
    expect(code).toContain(
      "pipelineTriggers(env.BRANCH_NAME == 'main' ? [cron('H 4 * * 1')] : [])",
    );
    expect(code.match(/\bcron\(/g)).toHaveLength(1);
  });

  // Jenkins folds builds that are waiting into one, which then has the causes of them all.
  it('calls a run the weekly one only where the timer is all that asked for it', () => {
    inOrder(
      code,
      "def timed = currentBuild.getBuildCauses('hudson.triggers.TimerTrigger$TimerTriggerCause').size()",
      'def weekly = timed > 0 && timed == currentBuild.getBuildCauses().size()',
    );
    expect(code.match(/\bweekly = /g)).toHaveLength(1);
  });

  it("works out the version straight after the checkout, from tags that it fetches with the job's own credential", () => {
    expect(stages.slice(0, 3).map(nameOf)).toEqual(['Checkout', 'Version', 'CI image']);
    const version = stage('Version');
    expect(version).toContain(
      'try { gitCred = scm.userRemoteConfigs[0].credentialsId } catch (ignored) { gitCred = env.HOTDOG_STUDIO_GIT_CREDENTIALS_ID }',
    );
    inOrder(
      version,
      "sshUserPrivateKey(credentialsId: gitCred, keyFileVariable: 'TAG_KEY')",
      'git fetch --no-tags origin "+refs/tags/v*:refs/tags/v*"',
      "script: 'bash scripts/ci-version.sh'",
      'if (!(version ==~ /\\d+\\.\\d+\\.\\d+/))',
      'error ',
      'currentBuild.displayName = "#${env.BUILD_NUMBER} v${version}"',
    );
  });

  // A weekly run tags nothing, so the next release has the version that it would have taken.
  it('numbers by the version the images of a build of main that is not the weekly one, and others by the branch', () => {
    expect(code).toContain(
      'def number = "${safe(env.BRANCH_NAME ?: \'branch\')}-${env.BUILD_NUMBER}"',
    );
    expect(stage('Version')).toMatch(/if \(main && !weekly\) \{\s*number = version\s*\}/);
    expect(code.match(/\bnumber = /g)).toHaveLength(2);
  });

  it('releases main alone, never in the weekly run, only to a registry that is named, and not without a credential', () => {
    const release = stage('Release');
    expect(release).toMatch(
      /if \(!main\) \{\s*echo [^\n]+\s*\} else if \(weekly\) \{\s*echo [^\n]+\s*\} else if \(!env\.HOTDOG_STUDIO_REGISTRY\) \{\s*echo [^\n]+\s*\} else if \(!gitCred\) \{\s*error noCredential\s*\} else \{/,
    );
    // Nothing is tagged in git or pushed anywhere outside that last branch.
    const writes = /docker push|git push|git [^\n]*\btag -a\b/;
    expect(code.replace(release, '')).not.toMatch(writes);
    expect(release.slice(0, release.indexOf('} else {'))).not.toMatch(writes);
  });

  // Release is hours away, and what Version knows already would stop it there.
  it('stops in Version a build that releases and has no credential, with the sentence of Release', () => {
    const version = stage('Version');
    inOrder(
      version,
      'if (main && !weekly && env.HOTDOG_STUDIO_REGISTRY) {',
      'if (!gitCred) {',
      'error noCredential',
    );
    expect(stage('Release')).toMatch(/else if \(!gitCred\) \{\s*error noCredential\s*\}/);
    expect(code).toMatch(/def noCredential = 'no checkout credential is visible to the pipeline,/);
  });

  it('stops in Version a build that releases, where a tag of its number is there already', () => {
    // The number is counted from the tags that HEAD reaches: one of that number is out of its reach.
    inOrder(
      stage('Version'),
      'if (main && !weekly && env.HOTDOG_STUDIO_REGISTRY) {',
      'if (sh(returnStatus: true, script: "git rev-parse --quiet --verify refs/tags/v${version}") == 0) {',
      'error "the tag v${version} exists already',
    );
    expect(/error "the tag v[^\n]+/.exec(stage('Version'))?.[0]).toMatch(
      /merge .*or delete the tag/,
    );
  });

  // A number is used up only once its tag exists, and latest is what the server follows.
  it('pushes the git tag before the image, and the version before latest', () => {
    const release = stage('Release');
    inOrder(
      release,
      'base=$(bash scripts/ci-version.sh --base)',
      'git log --no-merges --format=\'- %s\' "$base..HEAD"',
      'git -c user.name=Jenkins -c user.email=jenkins@ci.invalid tag -a "v$VERSION" -F "$WORKSPACE/.tagmsg"',
      'git push origin "refs/tags/v$VERSION"',
      'docker tag "$BUILT" "$REMOTE:$VERSION"',
      'docker push "$REMOTE:$VERSION"',
      'docker tag "$BUILT" "$REMOTE:latest"',
      'docker push "$REMOTE:latest"',
    );
    expect(code.match(/docker push/g)).toHaveLength(2);
    // Each of the two shells stops at the first command that fails.
    expect(release.match(/sh '''\s+set -e\n/g)).toHaveLength(2);
    expect(release).toContain('"BUILT=hotdog-studio:${number}"');
  });

  it('takes the registry from the globals alone, and logs in to none', () => {
    expect(code).toContain(
      "def remote = env.HOTDOG_STUDIO_REGISTRY ? \"${env.HOTDOG_STUDIO_REGISTRY}/${env.HOTDOG_STUDIO_REGISTRY_REPO ?: 'hotdogstudio/hotdog-studio'}\" : ''",
    );
    expect(code).not.toMatch(/HOTDOG_STUDIO_REGISTRY \?:|docker login/);
  });

  // The repository is public, and every address of the owner's comes from a Jenkins global.
  it('names no address', () => {
    expect(code.match(/\d+\.\d+\.\d+\.\d+/g)).toBeNull();
    expect(code).not.toMatch(/:\/\/|localhost/);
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

  it("takes off its images the names that only this build gives, and the registry's two, and never latest of its own", () => {
    const removed = [...code.matchAll(/^\s*(.*docker image rm .*)$/gm)];
    expect(removed.map(([, line]) => line)).toEqual([
      'docker image rm "hotdog-studio:$NUMBER-candidate" || true',
      'docker image rm "hotdog-studio:$NUMBER-untested" || true',
      '[ "$KEEP" = yes ] || docker image rm "hotdog-studio:$NUMBER" || true',
      '[ -z "$REMOTE" ] || docker image rm "$REMOTE:$VERSION" || true',
      '[ -z "$REMOTE" ] || docker image rm "$REMOTE:latest" || true',
    ]);
  });

  it('keeps hotdog-studio:<version> only where there is no registry to have it', () => {
    const cleanUp = stage('Reports and clean-up');
    expect(cleanUp).toContain('def keep = (main && !weekly && !env.HOTDOG_STUDIO_REGISTRY)');
    expect(cleanUp).toContain("\"KEEP=${keep ? 'yes' : 'no'}\"");
    expect(cleanUp).toContain('"REMOTE=${remote}"');
  });

  it('keeps thirty builds, and the reports of the last five', () => {
    expect(code).toContain(
      "buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '5'))",
    );
  });

  // In a scripted pipeline the result is still empty while an exception is on its way.
  it('sets the result of a build that an exception leaves, and throws the same exception on', () => {
    expect(code).toMatch(
      /def resultOf\(e\) \{\s*return e instanceof org\.jenkinsci\.plugins\.workflow\.steps\.FlowInterruptedException \? 'ABORTED' : 'FAILURE'\s*\}/,
    );
    expect(code).toMatch(
      /\} catch \(Throwable e\) \{\s*failure = e\s*currentBuild\.result = resultOf\(e\)\s*throw e\s*\} finally \{/,
    );
  });

  // A step whose plugin is missing throws an Error, which is no Exception.
  it('catches an Error as well as an exception', () => {
    expect(code).not.toMatch(/catch \(e\)/);
  });

  it('lets the error of a build that has failed leave, and not one of the clean-up after it', () => {
    expect(code).toMatch(
      /catch \(Throwable e\) \{\s*if \(failure != null\) \{\s*echo "the clean-up failed too: \$\{e\}"\s*\} else \{\s*currentBuild\.result = resultOf\(e\)\s*throw e\s*\}/,
    );
  });

  it('sends the message after the clean-up, whatever became of that', () => {
    expect(code).toMatch(/\} finally \{\s*notifyNtfy\(\)\s*\}/);
    inOrder(code, "stage('Reports and clean-up')", 'finally {\n            notifyNtfy()');
  });

  it('says nothing of a build that passes after one that passed', () => {
    inOrder(
      notify,
      'if (!env.HOTDOG_STUDIO_NTFY_URL) {',
      "def fixed = (result == 'SUCCESS' && previous != null && previous != 'SUCCESS')",
      "if (result == 'SUCCESS' && !fixed) { return }",
      'curl ',
    );
  });

  it('never puts the token on a line that Jenkins prints, and fails no build over a message', () => {
    expect(notify).toMatch(/sh '''\s+set \+x\s+curl /);
    expect(notify).toContain('|| echo "the message was not delivered"');
    expect(notify).toMatch(
      /try \{\s*withCredentials\(\[string\(credentialsId: 'ntfy-ci-token', variable: 'NTFY_TOKEN'\)\]\)/,
    );
    expect(code.match(/NTFY_TOKEN\b/g)).toHaveLength(2);
  });
});
