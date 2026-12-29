// hotdog.studio: every step of the CI contract (design spec, section 9), in order, and, only when a build
// parameter says so, a push of the release image and a deploy.
//
// A DRAFT, NOT YET RUN. No Jenkins job has run this file. The docker commands that make the build's network
// and container, copy the checkout in, run a command inside and remove them again were tried by hand, in the
// form `npm run in-image` gives them (scripts/ci/in-image.ts) or close to it. The Groovy around them, the
// volume for the processed photos, the push and the deploy were tried by nobody. Read it, and run it first on
// a branch, where both parameters do nothing.
//
// STAGES: Checkout -> CI image -> Install -> Lint -> Unit tests -> Fixture build -> Browser tests -> Visual
// regression -> Real build -> Candidate image -> Gates against the candidate -> Placeholders -> Quality summary
// -> Release image -> Release test -> Push (main, and only when PUSH is ticked) -> Deploy (main, and only when
// DEPLOY is ticked). A stage that fails stops the build. CI never passes --allow-placeholders, so no release
// image is built while a placeholder is left on the site, or there is no CV: until then a build stops at
// Placeholders, or, while the site links to a CV that is not in the build, at the gates against the candidate,
// where the link gate fails on it.
//
// WHERE THE STAGES RUN: on the default node, which needs the Docker command line, with its Compose plugin for
// Deploy, and nothing else: no Node and no browser. Every npm stage runs inside one container of the CI image
// (docker/ci/Dockerfile: Cypress's own image with WebKit's libraries and a Docker command line), on a copy of
// the checkout. No folder of the workspace is mounted, because the node is itself a container and a mount's
// source is a path of the host. The container is given the host's Docker socket, so the image scripts and the
// harness inside it drive the host's engine, and CANDIDATE_NETWORK names a network of the build's own on which
// the harness starts the candidate and reaches it by name.
//
// DOCKER ENGINE 25 OR NEWER, on the host: the candidate's health check uses --start-interval.
//
// NAMES: the build's container and network are hotdog-studio-ci-<job and build>. The harness names its
// candidate hotdog-studio-candidate-<random> and starts it on that network. After every build this file
// removes, by id, the containers on the build's own network, and nothing else: never a container by a name,
// and never `hotdog-studio`, which is the deployed one. It prunes nothing.
//
// BUILD NUMBERS: a build of main is BUILD_NUMBER as Jenkins gives it, so its release image is
// hotdog-studio:<n> and hotdog-studio:latest, names that it is given once the Release test has passed and not
// before. A build of another branch is <branch>-<n>, so it never makes a tag of main's, and
// scripts/image/tag.ts gives `latest` only to a build number that is a number. Two branches whose names differ
// only in a character that Docker does not take in a tag (feature/a and feature-a) can make the same one. A
// branch's images are removed when its build ends. A build of main that passes, the nightly one too, leaves its
// hotdog-studio:<n>, and nothing here removes that: remove the old ones by hand, as deploy/README.md says,
// which keeps the last five.
//
// THE JOB: a multibranch pipeline that polls the repository (no webhook: Jenkins is not exposed for one).
// The repository is public, so never build a pull request from a fork: in GitHub Branch Source, set the trust
// for pull requests from forks to Nobody, or discover branches only. This file refuses one as well, but a
// pull request can change this file, so the job's setting is the one that counts. A build of main runs every
// night too: adding photos does not touch git, and the nightly run also finds links that have rotted.
//
// Jenkins globals:
//   HOTDOG_STUDIO_PHOTOS_DIR   the folder of photo originals, as a path on the Docker host. Required: the real
//                              build is never made from the fixture photos here.
//   HOTDOG_STUDIO_REGISTRY     where Push sends the release image. Optional, 127.0.0.1:5000 when unset.
//   PROXY_NETWORK              read by deploy/docker-compose.yml. Optional.
// Parameters: PUSH and DEPLOY, both off unless ticked for one build.
// One Docker volume, hotdog-studio-photo-cache, keeps the processed photos between builds. Nothing here
// removes it.

if (env.CHANGE_FORK) {
    error "this is a pull request from the fork ${env.CHANGE_FORK}, and a fork is never built"
}

properties([
    disableConcurrentBuilds(),
    parameters([
        booleanParam(name: 'PUSH', defaultValue: false,
            description: 'Push the release image of this build to the registry (main only)'),
        booleanParam(name: 'DEPLOY', defaultValue: false,
            description: 'Run the release image of this build with deploy/docker-compose.yml (main only)'),
    ]),
    pipelineTriggers(
        [pollSCM('H/15 * * * *')] + (env.BRANCH_NAME == 'main' ? [cron('H 3 * * *')] : [])
    ),
])

// One npm script inside the build's container, with a timeout of its own.
def inCi(String container, int minutes, String command) {
    timeout(time: minutes, unit: 'MINUTES') {
        sh "docker exec ${container} ${command}"
    }
}

node {
    def main = (env.BRANCH_NAME == 'main')
    // Docker's own characters for a name and for a tag.
    def safe = { String text -> text.replaceAll(/[^A-Za-z0-9_.-]/, '-') }
    def number = main ? env.BUILD_NUMBER : "${safe(env.BRANCH_NAME ?: 'branch')}-${env.BUILD_NUMBER}"
    def ci = "hotdog-studio-ci-${safe(env.BUILD_TAG)}".toLowerCase()
    def registry = env.HOTDOG_STUDIO_REGISTRY ?: '127.0.0.1:5000'
    def ciImage = null
    def commit = null
    def started = false

    try {
        stage('Checkout') {
            timeout(time: 5, unit: 'MINUTES') {
                deleteDir()
                commit = checkout(scm).GIT_COMMIT
            }
        }

        stage('CI image') {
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

        stage('Install') {
            timeout(time: 20, unit: 'MINUTES') {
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

        stage('Lint') { inCi(ci, 10, 'npm run lint') }
        stage('Unit tests') { inCi(ci, 10, 'npm run test:unit') }
        stage('Fixture build') { inCi(ci, 10, 'npm run build:fixtures') }
        stage('Browser tests') { inCi(ci, 30, 'npm run test:e2e') }
        stage('Visual regression') { inCi(ci, 15, 'npm run test:visual') }
        // Through `npm run build`, never `astro build` on its own: it processes the photos first. And
        // NODE_ENV is set nowhere in this file: `development` switches off the refusal of a dev run's manifest.
        stage('Real build') { inCi(ci, 45, 'npm run build') }
        // Needs Docker Engine 25 or newer on the host, which the stage "CI image" has checked.
        stage('Candidate image') { inCi(ci, 10, 'npm run image:candidate') }
        stage('Gates against the candidate') { inCi(ci, 30, 'npm run test:prod') }
        stage('Placeholders') { inCi(ci, 5, 'npm run check:placeholders') }
        stage('Quality summary') { inCi(ci, 5, 'npm run quality:summary') }
        stage('Release image') { inCi(ci, 10, 'npm run image:release') }
        stage('Release test') { inCi(ci, 10, 'npm run test:release') }

        stage('Push') {
            if (!params.PUSH) {
                echo 'PUSH is not ticked: the release image stays on this engine'
            } else if (!main) {
                echo "branch '${env.BRANCH_NAME}' pushes nothing, only main does"
            } else {
                timeout(time: 10, unit: 'MINUTES') {
                    withEnv(["RELEASE=hotdog-studio:${number}", "REMOTE=${registry}/hotdog-studio:${number}"]) {
                        sh 'docker tag "$RELEASE" "$REMOTE" && docker push "$REMOTE" && docker image rm "$REMOTE"'
                    }
                }
            }
        }

        stage('Deploy') {
            if (!params.DEPLOY) {
                echo 'DEPLOY is not ticked: nothing is deployed'
            } else if (!main) {
                echo "branch '${env.BRANCH_NAME}' deploys nothing, only main does"
            } else {
                timeout(time: 10, unit: 'MINUTES') {
                    withEnv(["IMAGE_TAG=${number}"]) {
                        sh 'docker compose -f deploy/docker-compose.yml up -d'
                    }
                }
            }
        }
    } finally {
        stage('Reports and clean-up') {
            timeout(time: 10, unit: 'MINUTES') {
                withEnv(["CI_RUN=${ci}", "NUMBER=${number}", "KEEP=${main ? 'yes' : 'no'}"]) {
                    if (started) {
                        // Lighthouse's HTML reports and Cypress's screenshots are in the archive.
                        sh 'docker cp "$CI_RUN":/work/reports reports || echo "the build left no reports"'
                        junit testResults: 'reports/junit/*.xml', skipPublishingChecks: true, allowEmptyResults: true
                        archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
                    }
                    // By id, what is on the build's own network: its container, and a candidate that a stage
                    // which was stopped has left. Then the network, and the images that only this build
                    // names: the candidate always, a release image that did not pass its test (one that
                    // did has lost that name), and a branch's release image.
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
                    '''
                }
            }
        }
    }
}
