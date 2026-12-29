// hotdog.studio: every step of the CI contract (design spec, section 9), in order, and for a build of main a
// release: a git tag, and the image in a private registry. The results go to GitHub, where the repository is.
//
// STAGES: Checkout -> Version -> CI image -> Install -> Lint -> Unit tests -> Fixture build -> Browser tests
// -> Visual regression -> Real build -> Candidate image -> Gates against the candidate -> Placeholders
// -> Quality summary -> Release image -> Release test -> Release (main only) -> GitHub release -> Reports and
// clean-up. A stage that fails stops the build, and the last one runs whatever happened. CI never passes
// --allow-placeholders, so no release image is built while a placeholder is left on the site, or while it
// links to a file that is not in the build. A site with no CV passes.
//
// VERSIONS: scripts/ci-version.sh gives the commit MAJOR.MINOR.PATCH, from the newest v* git tag and the
// Conventional Commit prefixes since it (README, "Versions"). Git tags are the source of truth, and nothing is
// written back to the repository. The script needs one tag to count from, which is made by hand once. A build
// is named #<Jenkins' number> v<version>. A build of main that would release stops in "Version" unless its
// version is counted from the newest v* tag of all: an old commit does not take the place of a newer release.
//
// RELEASE: for main, once the release image has passed its test, and never in the weekly run. The git tag
// v<version> is pushed first, because a number is used up only once its tag exists, and then the image, as
// <registry>/<repository>:<version> and then as :latest. A failure after the tag leaves a gap in the numbers,
// and never two builds with one. With no registry named, nothing is tagged and nothing is pushed. The server
// that runs the site follows :latest with a timer of its own: this file tells it nothing and starts nothing.
//
// WHAT IS POSTED TO GITHUB, which whoever can see the repository can see, and nothing that is posted names
// this Jenkins or links to it. For a build that has released, a GitHub release of the tag
// (scripts/ci/github-release.ts): the gates and their figures, the commits, the reports as one file, and the
// quality summary once more as a file of its own, which the README's badge reads. It is the notice of a
// release and not the release, so a credential that is missing or refused skips it and any other failure
// makes the build unstable: nothing in it fails a build or takes anything back. For every build that checked
// out its commit, a status of that commit, with the release's page as its link where this build
// made one: "jenkins" for main, "jenkins/<branch>" for another branch and "jenkins/weekly" for the weekly run.
// The last two can build a commit that a release build of main has marked already, and are not to take that
// mark's place. Whatever goes wrong with the status is a line in the log.
//
// WHERE THE STAGES RUN: on the default node, which needs the Docker command line, git, bash, curl and
// timeout, and no Node and no browser. Every npm stage runs inside one container of the CI image
// (docker/ci/Dockerfile: Cypress's own image with WebKit's libraries and a Docker command line), on a copy of
// the checkout. No folder of the workspace is mounted, because the node is itself a container and a mount's
// source is a path of the host. The container is given the host's Docker socket, so the image scripts and the
// harness inside it drive the host's engine, and CANDIDATE_NETWORK names a network of the build's own on
// which the harness starts the candidate and reaches it by name.
//
// DOCKER ENGINE 25 OR NEWER, on the host: the candidate's health check uses --start-interval.
//
// NAMES: the build's container and network are hotdog-studio-ci-<job and build>. The harness names its
// candidate hotdog-studio-candidate-<random> and starts it on that network. After every build this file
// removes, by id, the containers on the build's own network, and nothing else: never a container by a name.
// It prunes nothing.
//
// IMAGES: a build of main that is not the weekly one numbers its images by the version. The weekly run and a
// build of another branch number theirs <branch>-<Jenkins' number>, as in main-12, so that neither takes a
// name of a release. Two branches whose names differ only in a character that Docker does not take in a tag
// (feature/a and feature-a) can make the same one.
//
// WHAT A RELEASE LEAVES: the tag v<version> in the repository; <registry>/<repository>:<version> and :latest
// in the registry; on the engine hotdog-studio:latest, so that the next build finds its layers, and neither
// of the registry's two names; and in Jenkins the results of the last thirty builds and the reports of the
// last five. On GitHub, the release v<version> with the reports. Each release moves hotdog-studio:latest to
// its own image, and the image that the name was on is left on the engine with no name. The engine's build
// cache holds a copy of dist/ and of the photos for every build, which the engine's own garbage collection
// keeps within bounds. This file prunes nothing. hotdog-studio:<version> stays on the engine only where there
// is no registry to have it, after a build of main that is not the weekly one with HOTDOG_STUDIO_REGISTRY
// unset. Nothing is tagged in git then, so the version does not advance and the next such build takes the
// name for its own image; and once a registry is named, a build of that version removes the name.
//
// THE JOB: a multibranch pipeline that scans the repository itself, and checks it out over SSH. The repository
// is public, so never build a pull request from a fork: in GitHub Branch Source, set the trust for pull
// requests from forks to Nobody, or discover branches only. This file refuses one as well, but a pull request
// can change this file, so the job's setting is the one that counts. Once a week main is built to find links
// that have rotted: that run checks and releases nothing. It is the weekly run only where the timer is all that
// asked for it: Jenkins folds builds that wait into one, and one that a push or a person also asked for
// releases. Adding photos does not touch git, so new ones go out with a build that is started by hand, which
// releases like any other.
//
// Jenkins globals:
//   HOTDOG_STUDIO_PHOTOS_DIR          the folder of photo originals, as a path on the Docker host. Required:
//                                     the real build is never made from the fixture photos here.
//   HOTDOG_STUDIO_REGISTRY            optional: the registry that a release goes to, as host[:port]. It is on a
//                                     private network and asks for no login.
//   HOTDOG_STUDIO_REGISTRY_REPO       optional: the repository there, hotdogstudio/hotdog-studio when unset.
//   HOTDOG_STUDIO_NTFY_URL            optional: the ntfy topic that is told of a build that did not pass, and
//                                     of the first that passes after one.
//   HOTDOG_STUDIO_GIT_CREDENTIALS_ID  optional: the checkout's credential, where this file may not read it from
//                                     the job.
//   HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID
//                                     optional: the credential that posts to GitHub. Without it no GitHub
//                                     release is made and no commit status is posted.
// Credentials:
//   the job's own SSH checkout credential, which must be allowed to push a tag;
//   ntfy-ci-token, a secret text: the token for the ntfy topic;
//   the one that HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID names, a "Username with password": a GitHub user and a
//   token that may write the repository's releases and commit statuses. Only the token is used.
// One Docker volume, hotdog-studio-photo-cache, keeps the processed photos between builds. Nothing here
// removes it.

if (env.CHANGE_FORK) {
    error "this is a pull request from the fork ${env.CHANGE_FORK}, and a fork is never built"
}

properties([
    disableConcurrentBuilds(),
    // A build's reports are large.
    buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '5')),
    // Weekly, because links rot. That run checks and releases nothing.
    pipelineTriggers(env.BRANCH_NAME == 'main' ? [cron('H 4 * * 1')] : []),
])

// One npm script inside the build's container, with a timeout of its own.
def inCi(String container, int minutes, String command) {
    timeout(time: minutes, unit: 'MINUTES') {
        sh "docker exec ${container} ${command}"
    }
}

// What a build that an exception leaves has come to: stopped, or failed.
def resultOf(e) {
    return e instanceof org.jenkinsci.plugins.workflow.steps.FlowInterruptedException ? 'ABORTED' : 'FAILURE'
}

// The tick or the cross that GitHub shows beside a commit. An unstable build counts as a success, which its
// description says, because every gate passed. Whatever goes wrong here is a line in the log.
def commitStatus(String commit, String release, String stoppedAt, String page, String context) {
    // A build whose checkout failed has no commit.
    if (!commit) { return }
    if (!env.HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID) {
        echo 'the Jenkins global HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID is not set: GitHub is not told how this commit fared'
        return
    }
    try {
        def result = currentBuild.currentResult ?: 'SUCCESS'
        def state = 'success'
        def description = release ? "v${release}: every gate passed" : 'every gate passed, nothing released'
        if (result == 'UNSTABLE') {
            description = "${description}; the build is unstable"
        } else if (result == 'ABORTED') {
            state = 'error'
            // A stage that runs out of time is thrown as a person's stop is, so the words fit both.
            description = "stopped, or out of time, at: ${stoppedAt}"
        } else if (result != 'SUCCESS') {
            state = 'failure'
            description = "stopped at: ${stoppedAt}"
        }
        // Only a plain address goes into the JSON. Nothing else in it can hold a character that would need
        // escaping: the sentences above, the names of the stages and a version.
        def link = page ==~ /[\w.:\/-]+/ ? ",\"target_url\":\"${page}\"" : ''
        def status = "{\"state\":\"${state}\",\"context\":\"${context}\",\"description\":\"${description}\"${link}}"
        withCredentials([usernamePassword(credentialsId: env.HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID, usernameVariable: 'GITHUB_USER', passwordVariable: 'GITHUB_TOKEN')]) {
            withEnv(["COMMIT=${commit}", "STATUS=${status}"]) {
                // The token reaches curl on its standard input and not as an argument. set +x: the shell would
                // print the line.
                sh '''
                    set +x
                    printf 'Authorization: Bearer %s\\n' "$GITHUB_TOKEN" | curl -fsS -m 15 -H @- \
                      -H 'Accept: application/vnd.github+json' -d "$STATUS" \
                      "https://api.github.com/repos/hotdog-Studio/hotdog-studio/statuses/$COMMIT" >/dev/null || echo "the commit status was not posted"
                '''
            }
        }
    } catch (Throwable e) {
        echo "the commit status was not posted: ${e}"
    }
}

// Tells the ntfy topic of a build that fails, is stopped or is unstable, and of the first that passes after
// one. Whatever goes wrong here is a line in the log and never a failed build.
def notifyNtfy() {
    if (!env.HOTDOG_STUDIO_NTFY_URL) {
        echo 'the Jenkins global HOTDOG_STUDIO_NTFY_URL is not set: nobody is told how this build went'
        return
    }
    def result = currentBuild.currentResult ?: 'SUCCESS'
    def previous = currentBuild.previousBuild?.result
    def fixed = (result == 'SUCCESS' && previous != null && previous != 'SUCCESS')
    if (result == 'SUCCESS' && !fixed) { return }
    def title = "${env.JOB_NAME} ${currentBuild.displayName} ${fixed ? 'fixed' : result}"
    def priority = fixed ? '1' : (result == 'UNSTABLE' ? '3' : '4')
    try {
        withCredentials([string(credentialsId: 'ntfy-ci-token', variable: 'NTFY_TOKEN')]) {
            withEnv(["TITLE=${title}", "PRIORITY=${priority}", "TAGS=${fixed ? 'white_check_mark' : 'x'}"]) {
                // set +x: the token is on the command line, and the shell would print the line.
                sh '''
                    set +x
                    curl -fsS -m 15 -H "Authorization: Bearer $NTFY_TOKEN" -H "Title: $TITLE" \
                      -H "Priority: $PRIORITY" -H "Tags: $TAGS" -H "Click: $BUILD_URL" \
                      -d "${BUILD_URL}console" "$HOTDOG_STUDIO_NTFY_URL" >/dev/null || echo "the message was not delivered"
                '''
            }
        }
    } catch (Throwable e) {
        echo "the credential ntfy-ci-token is not there, or the message could not be handed over: nobody is told how this build went (${e})"
    }
}

node {
    def main = (env.BRANCH_NAME == 'main')
    // The weekly run is one that the timer alone asked for. Jenkins folds builds that are waiting into one,
    // which keeps the causes of them all, and one that a push or a person also asked for releases.
    def timed = currentBuild.getBuildCauses('hudson.triggers.TimerTrigger$TimerTriggerCause').size()
    def weekly = timed > 0 && timed == currentBuild.getBuildCauses().size()
    // The name that the commit status goes by. A status takes the place of the one of the same name on
    // its commit, so the weekly run and each branch but main have their own. A branch's name can hold
    // characters that would end a string of JSON.
    def statusContext = weekly ? 'jenkins/weekly' : main ? 'jenkins' : "jenkins/${(env.BRANCH_NAME ?: 'branch').replaceAll(/[^A-Za-z0-9_.\/-]/, '-')}"
    // Docker's own characters for a name and for a tag.
    def safe = { String text -> text.replaceAll(/[^A-Za-z0-9_.-]/, '-') }
    // What the images are numbered by. The stage "Version" makes it the version for a build of main that is
    // not the weekly one.
    def number = "${safe(env.BRANCH_NAME ?: 'branch')}-${env.BUILD_NUMBER}"
    def ci = "hotdog-studio-ci-${safe(env.BUILD_TAG)}".toLowerCase()
    // The release image as the registry names it, or nothing where no registry is named.
    def remote = env.HOTDOG_STUDIO_REGISTRY ? "${env.HOTDOG_STUDIO_REGISTRY}/${env.HOTDOG_STUDIO_REGISTRY_REPO ?: 'hotdogstudio/hotdog-studio'}" : ''
    def ciImage = null
    def commit = null
    def version = null
    // The tag that the version was counted from. It is asked for before the new tag is made.
    def previousTag = null
    def gitCred = null
    def noCredential = 'no checkout credential is visible to the pipeline, so the tag cannot be pushed and nothing is released: the job needs an SSH checkout credential, and where the pipeline may not read it from the job, approve scm.userRemoteConfigs or set HOTDOG_STUDIO_GIT_CREDENTIALS_ID'
    def started = false
    // The exception that the build failed or was stopped with.
    def failure = null
    // True once this build has released its version, and the page of the GitHub release that it then made.
    def released = false
    def releasePage = ''
    // The stage that runs, so that a build which fails can say where it stopped.
    def current = ''
    def inStage = { String name, Closure body ->
        current = name
        stage(name) { body() }
    }

    try {
        inStage('Checkout') {
            timeout(time: 5, unit: 'MINUTES') {
                deleteDir()
                commit = checkout(scm).GIT_COMMIT
            }
        }

        inStage('Version') {
            timeout(time: 5, unit: 'MINUTES') {
                // The checkout does not promise tags, so they are fetched with the job's own credential.
                try { gitCred = scm.userRemoteConfigs[0].credentialsId } catch (ignored) { gitCred = env.HOTDOG_STUDIO_GIT_CREDENTIALS_ID }
                if (gitCred) {
                    withCredentials([sshUserPrivateKey(credentialsId: gitCred, keyFileVariable: 'TAG_KEY')]) {
                        withEnv(['GIT_SSH_COMMAND=ssh -i "$TAG_KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new']) {
                            sh 'git fetch --no-tags origin "+refs/tags/v*:refs/tags/v*"'
                        }
                    }
                } else {
                    echo 'no checkout credential is visible to the pipeline: the version is counted from the tags that the checkout brought'
                }
                version = sh(returnStdout: true, script: 'bash scripts/ci-version.sh').trim()
                if (!(version ==~ /\d+\.\d+\.\d+/)) {
                    error "scripts/ci-version.sh did not print a version: '${version}'"
                }
                previousTag = sh(returnStdout: true, script: 'bash scripts/ci-version.sh --base').trim()
                currentBuild.displayName = "#${env.BUILD_NUMBER} v${version}"
                // Not in the weekly run, which tags nothing: the next release has this same version.
                if (main && !weekly) {
                    number = version
                }
                // What would stop a release hours from now stops the build here.
                if (main && !weekly && env.HOTDOG_STUDIO_REGISTRY) {
                    if (!gitCred) {
                        error noCredential
                    }
                    // The version is counted from the newest tag that HEAD reaches. A higher one elsewhere
                    // says that HEAD does not come after the last release: a build of an old commit (a replay,
                    // or main pushed back), or a main that was rewritten. Its own number can be free all the
                    // same, and its release would move :latest, which the server follows, to older code.
                    def newest = sh(returnStdout: true, script: 'bash scripts/ci-version.sh --newest').trim()
                    if (newest != previousTag) {
                        error "this commit does not come after ${newest}, the newest release tag (it is counted from ${previousTag}), so its release would put older code on the server. Build the newest commit of main. Where that does not come after ${newest} either, because main was rewritten, merge the tag's commit into main, or delete the tag if nothing was released from it"
                    }
                }
            }
        }

        inStage('CI image') {
            // The first build pulls Cypress's image, which is large. Later ones come from the cache.
            timeout(time: 45, unit: 'MINUTES') {
                // The candidate's health check uses --start-interval, which came with Docker Engine 25.
                sh '''
                    engine=$(docker version --format '{{.Server.Version}}')
                    if [ "${engine%%.*}" -lt 25 ]; then
                      echo "Docker Engine $engine is too old: the candidate's health check needs 25 or newer"
                      exit 1
                    fi
                '''
                def cypress = sh(returnStdout: true,
                    script: "grep -m1 '^FROM cypress/included:' docker/ci/Dockerfile | cut -d: -f2").trim()
                if (!(cypress ==~ /\d+\.\d+\.\d+/)) {
                    error "docker/ci/Dockerfile names no version of Cypress: '${cypress}'"
                }
                ciImage = "hotdog-studio-ci:${cypress}"
                sh "docker build --tag ${ciImage} docker/ci"
            }
        }

        inStage('Install') {
            timeout(time: 30, unit: 'MINUTES') {
                if (!env.HOTDOG_STUDIO_PHOTOS_DIR) {
                    error 'the Jenkins global HOTDOG_STUDIO_PHOTOS_DIR is not set: the real build needs the photo originals'
                }
                started = true
                withEnv(["CI_RUN=${ci}", "CI_IMAGE=${ciImage}", "NUMBER=${number}", "COMMIT=${commit}"]) {
                    // The photo originals are mounted read-only from the host's own path. The checkout is
                    // copied in, not mounted.
                    sh '''
                        set -e
                        archive=$(mktemp)
                        trap 'rm -f "$archive"' EXIT
                        docker network create "$CI_RUN"
                        docker create --name "$CI_RUN" --init --network "$CI_RUN" \
                          --volume /var/run/docker.sock:/var/run/docker.sock \
                          --volume "$HOTDOG_STUDIO_PHOTOS_DIR":/photos:ro \
                          --volume hotdog-studio-photo-cache:/cache/photos \
                          --env CANDIDATE_NETWORK="$CI_RUN" \
                          --env PHOTOS_DIR=/photos --env PHOTOS_CACHE_DIR=/cache/photos \
                          --env BUILD_NUMBER="$NUMBER" --env GIT_COMMIT="$COMMIT" --env CI_NAME=Jenkins \
                          "$CI_IMAGE" sleep infinity
                        # By way of a file: a tar that cannot read something still writes an archive, and a
                        # pipe would hide how it ended.
                        tar -c --exclude=./.git -f "$archive" .
                        docker cp - "$CI_RUN":/work < "$archive"
                        docker start "$CI_RUN"
                        docker exec "$CI_RUN" npm ci --no-audit --no-fund
                    '''
                }
            }
        }

        inStage('Lint') { inCi(ci, 20, 'npm run lint') }
        inStage('Unit tests') { inCi(ci, 20, 'npm run test:unit') }
        inStage('Fixture build') { inCi(ci, 20, 'npm run build:fixtures') }
        inStage('Browser tests') { inCi(ci, 75, 'npm run test:e2e') }
        inStage('Visual regression') { inCi(ci, 45, 'npm run test:visual') }
        // Through `npm run build`, never `astro build` on its own: it processes the photos first. And
        // NODE_ENV is set nowhere in this file: `development` switches off the refusal of a dev run's manifest.
        // The first build may have to encode every photo.
        inStage('Real build') { inCi(ci, 120, 'npm run build') }
        // Needs Docker Engine 25 or newer on the host, which the stage "CI image" has checked.
        inStage('Candidate image') { inCi(ci, 20, 'npm run image:candidate') }
        inStage('Gates against the candidate') { inCi(ci, 60, 'npm run test:prod') }
        inStage('Placeholders') { inCi(ci, 5, 'npm run check:placeholders') }
        inStage('Quality summary') { inCi(ci, 5, 'npm run quality:summary') }
        inStage('Release image') { inCi(ci, 15, 'npm run image:release') }
        inStage('Release test') { inCi(ci, 15, 'npm run test:release') }

        inStage('Release') {
            timeout(time: 30, unit: 'MINUTES') {
                if (!main) {
                    echo "branch '${env.BRANCH_NAME}' releases nothing, only main does"
                } else if (weekly) {
                    echo 'this is the weekly run, which checks the site and releases nothing'
                } else if (!env.HOTDOG_STUDIO_REGISTRY) {
                    echo 'the Jenkins global HOTDOG_STUDIO_REGISTRY is not set: nothing is tagged and nothing is released'
                } else if (!gitCred) {
                    error noCredential
                } else {
                    // The tag first: a number is used up only once its tag exists.
                    withCredentials([sshUserPrivateKey(credentialsId: gitCred, keyFileVariable: 'TAG_KEY')]) {
                        withEnv(['GIT_SSH_COMMAND=ssh -i "$TAG_KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new', "VERSION=${version}", "PREVIOUS_TAG=${previousTag}"]) {
                            sh '''
                                set -e
                                { echo "hotdog.studio v$VERSION"; echo; git log --no-merges --format='- %s' "$PREVIOUS_TAG..HEAD"; } > "$WORKSPACE/.tagmsg"
                                git -c user.name=Jenkins -c user.email=jenkins@ci.invalid tag -a "v$VERSION" -F "$WORKSPACE/.tagmsg"
                                rm -f "$WORKSPACE/.tagmsg"
                                git push origin "refs/tags/v$VERSION"
                            '''
                        }
                    }
                    // Then the image, and latest last: it is the name that the server follows.
                    withEnv(["BUILT=hotdog-studio:${number}", "REMOTE=${remote}", "VERSION=${version}"]) {
                        sh '''
                            set -e
                            docker tag "$BUILT" "$REMOTE:$VERSION"
                            docker push "$REMOTE:$VERSION"
                            docker tag "$BUILT" "$REMOTE:latest"
                            docker push "$REMOTE:latest"
                        '''
                    }
                    released = true
                }
            }
        }

        // The notice of the release, on GitHub, with the reports. The tag and the image are the release, so
        // nothing in here fails the build: a credential that is missing or refused is a line in the log, and any
        // other failure makes the build unstable. The stage's own time running out is thrown as a person's stop
        // is, and would end a released build as ABORTED, so the shell ends each docker command first: together
        // they stay within the stage's time, and the script's own limits within that of the command it runs in.
        inStage('GitHub release') {
            timeout(time: 10, unit: 'MINUTES') {
                if (!released) {
                    echo 'this build has released nothing, so it makes no GitHub release'
                } else if (!env.HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID) {
                    echo 'the Jenkins global HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID is not set: no GitHub release is made'
                } else {
                    def bound = false
                    try {
                        withCredentials([usernamePassword(credentialsId: env.HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID, usernameVariable: 'GITHUB_USER', passwordVariable: 'GITHUB_TOKEN')]) {
                            bound = true
                            withEnv(["CI_RUN=${ci}", "VERSION=${version}", "PREVIOUS_TAG=${previousTag}"]) {
                                // The container has no git, so the commits are listed here. A name with no
                                // value after --env hands the value over from this shell's own environment, so
                                // that the token is on no command line. The two addresses of Jenkins are for
                                // the script's guard, which lets neither of their host names out.
                                def code = sh(returnStatus: true, script: '''
                                    set -e
                                    git log --no-merges --format='%h%x09%s' "$PREVIOUS_TAG..HEAD" > "$WORKSPACE/.commits.txt"
                                    timeout -k 5 20 docker cp "$WORKSPACE/.commits.txt" "$CI_RUN":/work/.commits.txt
                                    timeout -k 10 520 docker exec --env GITHUB_TOKEN --env VERSION --env PREVIOUS_TAG --env JENKINS_URL --env BUILD_URL \
                                      "$CI_RUN" npm run github:release
                                ''')
                                if (code == 3) {
                                    echo 'the GitHub release was skipped: the script says why above'
                                } else if (code != 0) {
                                    unstable 'the GitHub release failed: the tag and the image are released all the same'
                                }
                                releasePage = sh(returnStdout: true, script: 'timeout -k 5 10 docker exec "$CI_RUN" cat /work/.release-page 2>/dev/null || true').trim()
                            }
                        }
                    } catch (Throwable e) {
                        // A build that is being stopped stays stopped.
                        if (resultOf(e) == 'ABORTED') { throw e }
                        if (bound) {
                            unstable "the GitHub release failed: ${e}"
                        } else {
                            echo "no GitHub release: the credential that HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID names is not there (${e})"
                        }
                    }
                }
            }
        }
    } catch (Throwable e) {
        // Throwable, because a step whose plugin is missing throws an Error. In a scripted pipeline the result
        // is still empty while it is on its way, so it is set here, for the message below.
        failure = e
        currentBuild.result = resultOf(e)
        throw e
    } finally {
        try {
            stage('Reports and clean-up') {
                timeout(time: 10, unit: 'MINUTES') {
                    def keep = (main && !weekly && !env.HOTDOG_STUDIO_REGISTRY)
                    withEnv(["CI_RUN=${ci}", "NUMBER=${number}", "KEEP=${keep ? 'yes' : 'no'}", "REMOTE=${remote}", "VERSION=${version ?: ''}"]) {
                        if (started) {
                            // Lighthouse's HTML reports and Cypress's screenshots are in the archive.
                            sh 'docker cp "$CI_RUN":/work/reports reports || echo "the build left no reports"'
                            junit testResults: 'reports/junit/*.xml', skipPublishingChecks: true, allowEmptyResults: true
                            archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
                        }
                        // By id, what is on the build's own network: its container, and a candidate that a
                        // stage which was stopped has left. Then the network, and the names that only this
                        // build gives: the candidate's and the untested one always, the release image's own
                        // unless there is no registry to have it, and the registry's two.
                        sh '''
                            # Three times: a stage that was stopped may have left the engine making a candidate
                            # still. A removal that fails must not end the clean-up: the next pass looks again.
                            for pass in 1 2 3; do
                                docker ps --all --quiet --filter network="$CI_RUN" | xargs -r docker rm --force --volumes || true
                                sleep 1
                            done
                            docker network rm "$CI_RUN" || true
                            docker image rm "hotdog-studio:$NUMBER-candidate" || true
                            docker image rm "hotdog-studio:$NUMBER-untested" || true
                            [ "$KEEP" = yes ] || docker image rm "hotdog-studio:$NUMBER" || true
                            [ -z "$REMOTE" ] || docker image rm "$REMOTE:$VERSION" || true
                            [ -z "$REMOTE" ] || docker image rm "$REMOTE:latest" || true
                        '''
                    }
                }
            }
        } catch (Throwable e) {
            // The error of a build that has failed already is the one that leaves. A clean-up that threw
            // would hide it, and one that ran out of time would turn FAILURE into ABORTED.
            if (failure != null) {
                echo "the clean-up failed too: ${e}"
            } else {
                current = 'Reports and clean-up'
                currentBuild.result = resultOf(e)
                throw e
            }
        } finally {
            commitStatus(commit, released ? version : '', current, releasePage, statusContext)
            notifyNtfy()
        }
    }
}
