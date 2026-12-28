#!/bin/sh
# Xcode build phase: puts the colouring part of the site inside the app, fresh each build.
set -e
node="${NODE_BINARY:-$(PATH="$PATH:/opt/homebrew/bin:/usr/local/bin" command -v node || true)}"
[ -x "$node" ] || { echo "error: Node.js was not found. Install it, or set the NODE_BINARY build setting to its full path."; exit 1; }
out="${TARGET_BUILD_DIR:?}/${UNLOCALIZED_RESOURCES_FOLDER_PATH:?}/www"
rm -rf "$out"
"$node" "$SRCROOT/../../scripts/coloring-www.mjs" "$out"
