#!/bin/bash
# A real signal to a run of `npm run test:prod` (design §6.9) or of `npm run verify`, for the CI
# image, where a signal is a signal and the harness reaches the candidate by its name:
#
#   npm run in-image -- --docker -- bash -c "PHOTOS_DIR=fixtures/photos npm run build \
#     && npm run image:candidate && bash scripts/ci/interrupt-trial.sh INT health"
#   npm run in-image -- --docker -- bash scripts/ci/interrupt-trial.sh INT e2e 30 verify
#
# The first argument is INT, TERM or HUP. The second says when: `health`, while the harness waits
# for the candidate to become healthy, or the name of a stage, while that stage runs. The third,
# which may be left out, is how many seconds into that to wait, so that a browser is up. With
# `verify` as the fourth, the run is `npm run verify -- --allow-placeholders` in place of
# `npm run test:prod`, and the second may also be `e2e`, its browser suite. The signal goes to the
# run's whole process group, as a terminal sends it. Prints how the run ended, and exits 1 if a
# candidate on this run's network or a process of the run is still there, if the run passed, or if
# the signal came too late for what the second argument names: that was over when the signal was
# sent, or the run's summary says that the stage passed. A shorter wait is then what is needed.
set -u
signal=${1:?INT, TERM or HUP}
when=${2:?health, or the name of a stage}
delay=${3:-0}
of=${4:-test:prod}
network=${CANDIDATE_NETWORK:?run this through \`npm run in-image -- --docker\`}

case "$of" in
  test:prod) run_this=(npm run test:prod) ;;
  verify) run_this=(npm run verify -- --allow-placeholders) ;;
  *) echo "The fourth argument is \"verify\", or it is left out"; exit 2 ;;
esac
case "$when" in
  health) program='' ;;
  e2e) program='scripts/e2e/run[.]ts' ;;
  container) program='vitest[.]container[.]config' ;;
  a11y | smoke) program="scripts/prod/browser[.]ts $when" ;;
  links) program='scripts/prod/links[.]ts' ;;
  privacy) program='scripts/privacy-scan[.]ts' ;;
  lighthouse) program='scripts/prod/lighthouse[.]ts' ;;
  *) echo "No stage is called \"$when\""; exit 2 ;;
esac

candidates() { docker ps --all --filter "network=$network" --filter name=hotdog-studio-candidate- "$@"; }
reached() {
  if [ -z "$program" ]; then
    [ -n "$(candidates --quiet --filter health=starting)" ]
  else
    pgrep -f "$program" > /dev/null
  fi
}

log=$(mktemp)
# A session of its own, as a terminal gives a command it starts.
setsid "${run_this[@]}" > "$log" 2>&1 &
run=$!
until reached; do
  if ! kill -0 "$run" 2> /dev/null; then
    echo "The run ended before \"$when\" came. Its output ends:"
    tail -n 20 "$log"
    exit 1
  fi
  sleep 0.05
done
sleep "$delay"
browsers=$(pgrep -c -f "chrome|Xvfb")
# A trial whose signal misses what it names proves nothing of it. The signal is sent all the same,
# so that the run ends and removes what it made.
late=''
reached || late=yes
kill -s "$signal" -- "-$run"
wait "$run"
code=$?
# npm goes at once, and what it ran goes on removing what it made. The run has ended when its
# group is empty. A minute is far more than it is given.
for _ in $(seq 600); do
  kill -0 -- "-$run" 2> /dev/null || break
  sleep 0.1
done
# What is still going a second after that is not on its way out.
sleep 1

echo "== SIG$signal, $delay s into \"$when\", with $browsers browser processes running: the run exited with code $code"
sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -E 'interrupted|cut short|did not run|(passed|FAILED) \(' | tail -n 12
# A stage can end between the last look and the signal: the summary has the last word.
sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -qE "^$when +passed \(" && late=yes
left=$(candidates --format '{{.Names}} ({{.Status}})')
going=$(pgrep -a -f 'chrome|Cypress|Xvfb|vitest|astro|scripts/(prod|e2e|verify)/|privacy-scan|lhci' | grep -v interrupt-trial)
rm -f "$log"
[ -z "$left" ] || echo "Left behind, containers: $left"
[ -z "$going" ] || echo "Left behind, processes: $going"
if [ -n "$left" ] || [ -n "$going" ]; then exit 1; fi
if [ "$code" -eq 0 ]; then
  echo "The run passed: the signal came too late to interrupt anything."
  exit 1
fi
if [ -n "$late" ]; then
  echo "The signal came too late for \"$when\": make the wait, $delay s, shorter."
  exit 1
fi
echo "Nothing is left."
