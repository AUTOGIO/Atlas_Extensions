#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
FAIL=0
for d in \
  scope-governor \
  ai-prompt-launcher \
  tab-compression-console \
  ai-tool-router \
  execution-checklist-overlay \
  github-repo-radar \
  finance-research-capture \
  ; do
  echo "==> npm test: $d"
  (cd "$ROOT/$d" && npm test) || FAIL=1
done

for d in \
  scope-governor \
  ai-prompt-launcher \
  tab-compression-console \
  ai-tool-router \
  execution-checklist-overlay \
  github-repo-radar \
  finance-research-capture \
  ; do
  if [[ ! -f "$ROOT/$d/dist/manifest.json" ]]; then
    echo "missing: $d/dist/manifest.json"
    FAIL=1
  else
    echo "ok: $d/dist/manifest.json"
  fi
done

exit "$FAIL"
