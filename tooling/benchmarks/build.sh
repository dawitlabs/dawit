#!/usr/bin/env bash
# Production build duration via hyperfine, with the Astro cache cleared before
# every run so no run benefits from a previous one.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
mkdir -p tooling/benchmarks/results

hyperfine \
  --warmup 1 \
  --runs "${RUNS:-3}" \
  --prepare 'rm -rf apps/web/dist apps/web/.astro apps/web/node_modules/.vite' \
  --export-json tooling/benchmarks/results/build.json \
  --export-markdown tooling/benchmarks/results/build.md \
  'nice -n 19 pnpm --filter @blog/web build'

cat tooling/benchmarks/results/build.md
