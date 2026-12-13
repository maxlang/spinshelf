#!/bin/sh
set -eu
# Archive only the distributable source and sample assets.
rm -f dist/spinshelf-source.zip
zip -q -9 dist/spinshelf-source.zip .nojekyll index.html README.md HANDOFF.md RESEARCH.md PATCH-AUDIT.md package.json *.test.js package-source.sh tools/*.mjs tools/beauty/*.py tools/*.json tools/comparison/*.py tools/comparison/*.cpp tools/comparison/*.mjs dist/*.js dist/*.html dist/*.css dist/assets/*
unzip -tq dist/spinshelf-source.zip
