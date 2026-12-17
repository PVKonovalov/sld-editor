#!/usr/bin/env bash
# Tags the next version on main and pushes it: vX.Y.Z, from the latest v* tag.
# Usage: scripts/release.sh [patch|minor|major|X.Y.Z]   (default patch)
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

bump="${1:-patch}"

[[ "$(git rev-parse --abbrev-ref HEAD)" == "main" ]] || { echo "release only from main" >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "working tree is not clean" >&2; exit 1; }
git fetch --tags --quiet
[[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || { echo "main differs from its upstream: pull or push first" >&2; exit 1; }

last="$(git describe --tags --abbrev=0 --match 'v[0-9]*' 2>/dev/null || echo v0.0.0)"
[[ "$(git rev-list "${last}..HEAD" --count 2>/dev/null || echo 1)" != 0 ]] || { echo "no commits since ${last}" >&2; exit 1; }

IFS=. read -r major minor patch <<<"${last#v}"
case "$bump" in
  patch) next="${major}.${minor}.$((patch + 1))" ;;
  minor) next="${major}.$((minor + 1)).0" ;;
  major) next="$((major + 1)).0.0" ;;
  [0-9]*.[0-9]*.[0-9]*) next="$bump" ;;
  *) echo "usage: $0 [patch|minor|major|X.Y.Z]" >&2; exit 1 ;;
esac
tag="v${next}"
git rev-parse -q --verify "refs/tags/${tag}" >/dev/null && { echo "tag ${tag} exists" >&2; exit 1; }

echo "${last} -> ${tag}"
git log --pretty='* %s (%h)' "${last}..HEAD"
git tag -a "$tag" -m "release ${tag}"
git push origin "$tag"
echo "released ${tag}"
