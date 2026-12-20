#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git diff --quiet HEAD || { echo 'Commit changes before publishing.' >&2; exit 1; }
git fetch origin main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" || { echo 'Publish from the current origin/main commit.' >&2; exit 1; }
npm ci --no-audit --no-fund
npm run build

# Publish the Vite production bundle (dist/) to the gh-pages branch without switching branches.
scratch=$(mktemp -d)
export GIT_INDEX_FILE="$scratch/index"
trap 'rm -f "$scratch/index"; rmdir "$scratch"' EXIT
git read-tree --empty
while IFS= read -r -d '' file; do
 rel="${file#dist/}"
 blob=$(git hash-object -w "$file")
 git update-index --add --cacheinfo 100644,"$blob","$rel"
done < <(find dist -type f -print0)
git update-index --add --cacheinfo 100644,"$(git hash-object -w --stdin </dev/null)",.nojekyll
tree=$(git write-tree)
parent=()
if git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
 git fetch origin gh-pages
 parent=(-p "$(git rev-parse FETCH_HEAD)")
fi
commit=$(git commit-tree "$tree" ${parent[@]+"${parent[@]}"} -m "Publish walkthrough $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
