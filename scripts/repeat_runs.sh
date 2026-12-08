#!/usr/bin/env bash
# Repeat the 8- and 16-thread configurations twice more (logs suffixed _r2, _r3).
cd "$(dirname "$0")/.."
for r in 2 3; do
  REP=$r THREADS="8 16" SKIP_MPI=1 ./scripts/run_benchmarks.sh
done
