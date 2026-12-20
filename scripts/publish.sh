#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git diff --quiet HEAD || { echo 'Commit changes before publishing.' >&2; exit 1; }
git fetch origin main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" || { echo 'Publish from the current origin/main commit.' >&2; exit 1; }
# Build an independent Pages tree without switching branches or adding private photos.
scratch=$(mktemp -d)
export GIT_INDEX_FILE="$scratch/index"
trap 'rm -f "$scratch/index"; rmdir "$scratch"' EXIT
git read-tree --empty
git ls-tree -r --name-only HEAD src assets | git update-index --add --stdin
git add -f index.html
git update-index --add --cacheinfo 100644,"$(git hash-object -w --stdin </dev/null)",.nojekyll
tree=$(git write-tree)
parent=()
if git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
 git fetch origin gh-pages
 parent=(-p "$(git rev-parse FETCH_HEAD)")
fi
commit=$(git commit-tree "$tree" ${parent[@]+"${parent[@]}"} -m "Publish walkthrough $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
