#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDS=()

cleanup() {
  if [[ "${#PIDS[@]}" -gt 0 ]]; then
    kill "${PIDS[@]}" 2>/dev/null || true
    wait "${PIDS[@]}" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

for d in \
  scope-governor \
  ai-prompt-launcher \
  tab-compression-console \
  ai-tool-router \
  execution-checklist-overlay \
  github-repo-radar \
  finance-research-capture \
  ; do
  echo "==> npm run build: $d"
  (cd "$ROOT/$d" && npm run build)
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
  echo "==> npm run watch: $d"
  (cd "$ROOT/$d" && npm run watch) &
  PIDS+=("$!")
done

wait "${PIDS[@]}"
