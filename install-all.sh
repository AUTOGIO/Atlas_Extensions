#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
for d in \
  scope-governor \
  ai-prompt-launcher \
  tab-compression-console \
  ai-tool-router \
  execution-checklist-overlay \
  github-repo-radar \
  finance-research-capture \
  ; do
  echo "==> npm install: $d"
  (cd "$ROOT/$d" && npm install)
done
echo "All installs done."
