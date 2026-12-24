#!/usr/bin/env bash
# Stops a release whose tag ($TAG) is not `v` + the version of package.json, or whose commit ($GITHUB_SHA) main never was at.
set -euo pipefail

version="v$(node -p "require('./package.json').version")"
if [ "$TAG" != "$version" ]; then
  echo "::error::The tag is $TAG, but package.json says $version."
  exit 1
fi

# The full name: a tag could be called `main` too.
git fetch --quiet origin refs/heads/main
# The first parents are the states of main. A commit from the inside of a merged pull request is not one of them.
if ! git rev-list --first-parent FETCH_HEAD | grep -x "$GITHUB_SHA" > /dev/null; then
  echo "::error::main was never at the commit of this release, $GITHUB_SHA."
  exit 1
fi
echo "$TAG is the version, and main was at $GITHUB_SHA."
