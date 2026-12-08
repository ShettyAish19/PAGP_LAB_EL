#!/usr/bin/env bash
# Follow-up experiments:
#   1. core probe: single-thread speed of every logical CPU          -> results/core_probe.csv
#   2. 1-thread runs pinned to the fastest and slowest logical CPU    -> results/logs/pinned_*.log
#   3. extra invocations of 1/2/4 threads (stronger speedup baseline) -> results/logs/threads_*_r2/_r3.log
#   4. BFS/SSSP/BC from 5 roots at 8 threads + reference per root     -> results/logs/roots_*.log
set -euo pipefail
cd "$(dirname "$0")/.."
DATA=datasets/enwiki-2013
V=4206785
mkdir -p results/logs

make -j8 2>&1 | grep -E 'error' || true
gcc -O2 -o tools/validate/core_probe tools/validate/core_probe.c
g++ -O2 -std=c++17 -o tools/validate/pick_roots tools/validate/pick_roots.cpp

args_for() { # algo root
  case "$1" in
    bfs|bc)   echo "$DATA/enwiki-2013.bin $V $2" ;;
    sssp)     echo "$DATA/enwiki-2013-weighted.bin $V $2" ;;
    cc)       echo "$DATA/enwiki-2013.bin $V" ;;
    pagerank) echo "$DATA/enwiki-2013.bin $V 10" ;;
  esac
}

# ---- 1. core probe (3 rounds, interleaved over CPUs)
echo ">>> core probe"
NCPU=$(nproc)
echo "cpu,round,seconds" > results/core_probe.csv
for round in 1 2 3; do
  for c in $(seq 0 $((NCPU - 1))); do
    echo "$c,$round,$(taskset -c "$c" ./tools/validate/core_probe | cut -d' ' -f1)" >> results/core_probe.csv
  done
done
read FAST SLOW < <(awk -F, 'NR>1 {s[$1]+=$3; n[$1]++} END {for (c in s) print s[c]/n[c], c}' results/core_probe.csv \
                  | sort -n | awk 'NR==1 {f=$2} {l=$2} END {print f, l}')
echo "fastest cpu=$FAST slowest cpu=$SLOW"

# ---- 2. pinned single-thread runs
for algo in bfs cc sssp pagerank bc; do
  for c in "$FAST" "$SLOW"; do
    echo ">>> pinned $algo cpu=$c"
    OMP_NUM_THREADS=1 mpirun --bind-to none -np 1 -x OMP_NUM_THREADS \
      taskset -c "$c" /usr/bin/time -v ./toolkits/$algo $(args_for $algo 0) > results/logs/pinned_${algo}_cpu${c}.log 2>&1
    grep exec_time results/logs/pinned_${algo}_cpu${c}.log | tr '\n' ' '; echo
  done
done

# ---- 4. multiple roots (0 + 4 random, seed 42), 8 threads
ROOTS="0 $(./tools/validate/pick_roots $DATA/enwiki-2013.bin $V 4 42 | tr '\n' ' ')"
echo "$ROOTS" > results/roots.txt
for r in $ROOTS; do
  echo ">>> reference root=$r"
  ./tools/validate/reference $DATA/enwiki-2013.bin $V "$r" 10 > results/logs/reference_root${r}.log
  for algo in bfs sssp bc; do
    echo ">>> roots $algo root=$r"
    OMP_NUM_THREADS=8 mpirun --bind-to none -np 1 -x OMP_NUM_THREADS \
      /usr/bin/time -v ./toolkits/$algo $(args_for $algo "$r") > results/logs/roots_${algo}_root${r}.log 2>&1
    grep exec_time results/logs/roots_${algo}_root${r}.log | tr '\n' ' '; echo
  done
done

# ---- 3. stronger baseline: 2 more invocations of 1, 2, 4 threads
for rep in 2 3; do
  REP=$rep THREADS="1 2 4" SKIP_MPI=1 ./scripts/run_benchmarks.sh
done
echo "all improvements done"
