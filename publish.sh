#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git diff --quiet HEAD || { echo 'Commit changes before publishing.' >&2; exit 1; }
git fetch origin main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" || { echo 'Publish from the current origin/main commit.' >&2; exit 1; }
npm ci --ignore-scripts --no-audit --no-fund
# Build an independent Pages tree without switching branches or adding private photos.
scratch=$(mktemp -d)
export GIT_INDEX_FILE="$scratch/index"
trap 'rm -f "$scratch/index"; rmdir "$scratch"' EXIT
git read-tree --empty
git ls-tree -r --name-only HEAD | grep -E '\.js$' | git update-index --add --stdin
git add -f index.html controls.css artwork.jpg festival.jpg foliage.jpg visualisatie.jpg 'Plattegrond VDL KWL3.jpg' \
  people/{walker.glb,README.md}
(
 cd node_modules/three
 git add -f LICENSE build/three.{core,module}.js \
   examples/jsm/geometries/RoundedBoxGeometry.js \
   examples/jsm/loaders/{GLTFLoader,KTX2Loader}.js \
   examples/jsm/utils/{BufferGeometryUtils,SkeletonUtils,WorkerPool}.js \
   examples/jsm/postprocessing/Pass.js examples/jsm/math/ColorSpaces.js \
   examples/jsm/libs/{meshopt_decoder,ktx-parse,zstddec}.module.js \
   examples/jsm/libs/basis/basis_transcoder.{js,wasm}
)
git update-index --add --cacheinfo 100644,"$(git hash-object -w --stdin </dev/null)",.nojekyll
tree=$(git write-tree)
parent=()
if git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
 git fetch origin gh-pages
 parent=(-p "$(git rev-parse FETCH_HEAD)")
fi
commit=$(git commit-tree "$tree" ${parent[@]+"${parent[@]}"} -m "Publish walkthrough $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
