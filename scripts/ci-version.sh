#!/usr/bin/env bash
# scripts/ci-version.sh - the version of the commit being built, derived from git tags and Conventional
# Commit subjects. Tags are the source of truth; nothing is written back to the repo.
#
#   scripts/ci-version.sh                      next version: newest reachable v<M>.<m>.<p> tag + the commits since it
#   scripts/ci-version.sh --base               the tag it counts from
#   scripts/ci-version.sh --newest             the highest v<M>.<m>.<p> tag of all, reachable or not: the
#                                              pipeline releases only where that is the tag it counts from
#   scripts/ci-version.sh --replay <major> [<from-commit>]
#                                              derive a version by replaying the whole history from <from-commit>
#                                              (default: the root commit) with the major pinned
#
# Rules, applied to the commits between the tag and HEAD (ONE increment per build, the biggest kind wins):
#   a `type!:` subject or a "BREAKING CHANGE:" footer  -> MAJOR+1 .0.0
#   any `feat:` / `feat(scope):`                       -> MINOR+1 .0
#   anything else (fix, chore, docs, test, ci, ...)    -> PATCH+1
# HEAD sitting exactly on the tag -> the next patch version, and never the tag's own: the photos are not in git,
# so a new build of the same commit can hold other photos, and two releases never share a number.
# Merge commits carry no type and are skipped. Output: `1.4.2` (no `v`).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

RE_BREAKING='^[a-z]+(\([^)]*\))?!:'   # feat!: / fix(scope)!: - the "!" marks a breaking change
RE_FOOTER=$'\nBREAKING[ -]CHANGE: '    # the footer form: a LINE that starts "BREAKING CHANGE: ..." (prose mentioning the words does not count)
RE_FEAT='^feat(\([^)]*\))?:'

# reads NUL-separated "subject\nbody" records on stdin; prints major | minor | patch.
# It reads every record, whatever it has found: to stop at a breaking change would close the pipe while git
# log still writes into it, which ends git, and by pipefail this script, with 141 and nothing printed.
bump_of() {
  local b=patch rec subj
  while IFS= read -r -d '' rec; do
    subj=${rec%%$'\n'*}
    if [[ $subj =~ $RE_BREAKING ]] || [[ $rec =~ $RE_FOOTER ]]; then
      b=major
    elif [[ $b != major && $subj =~ $RE_FEAT ]]; then
      b=minor
    fi
  done
  echo "$b"
}

# inc <M.m.p> <major|minor|patch>
inc() {
  local M m p; IFS=. read -r M m p <<<"$1"
  case "$2" in
    major) echo "$((M + 1)).0.0" ;;
    minor) echo "$M.$((m + 1)).0" ;;
    patch) echo "$M.$m.$((p + 1))" ;;
  esac
}

# The highest v<M>.<m>.<p> tag of those that the arguments leave, or nothing: all of them with none,
# and with `--merged HEAD` those that HEAD can reach. Highest by number, so that of two tags on one
# commit it is the newer, and a tag of another shape is passed over.
newest_tag() {
  git tag --list 'v[0-9]*' "$@" --sort=-version:refname \
    | sed -nE '/^v[0-9]+\.[0-9]+\.[0-9]+$/p' | sed -n 1p
}

case "${1:-}" in
  --replay)
    major=${2:?usage: --replay <major> [<from-commit>]}
    from=${3:-$(git rev-list --max-parents=0 HEAD | tail -1)}
    v="$major.0.0"
    while IFS= read -r -d '' rec; do
      b=$(printf '%s\0' "$rec" | bump_of)
      [ "$b" = major ] && b=minor      # the major is pinned by hand when seeding
      v=$(inc "$v" "$b")
    done < <(git log -z --reverse --no-merges --format='%s%n%b' "$from..HEAD")
    echo "$v"; exit 0 ;;
  --base)
    base=$(newest_tag --merged HEAD); echo "${base:-(none)}"; exit 0 ;;
  --newest)
    newest=$(newest_tag); echo "${newest:-(none)}"; exit 0 ;;
  "") ;;
  *) echo "usage: $0 [--base | --newest | --replay <major> [<from-commit>]]" >&2; exit 2 ;;
esac

base=$(newest_tag --merged HEAD)
if [ -z "$base" ]; then
  echo "no v<major>.<minor>.<patch> tag is reachable from HEAD - seed one first (see README, 'Versions')" >&2
  exit 1
fi
bump=$(git log -z --no-merges --format='%s%n%b' "$base..HEAD" | bump_of)
inc "${base#v}" "$bump"
