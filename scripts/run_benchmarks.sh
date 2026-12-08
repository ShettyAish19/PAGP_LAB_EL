#!/usr/bin/env bash
# Benchmark all five GeminiGraph toolkits on enwiki-2013.
#   Experiment 1: OpenMP thread scaling, 1 MPI process, threads in $THREADS
#   Experiment 2: MPI process scaling on one machine, total threads = 16
# Each toolkit invocation runs its algorithm 6 times (1 warm-up + 5 measured).
# Logs go to results/logs/<experiment>_<algo>_np<P>_t<T>.log
set -euo pipefail
cd "$(dirname "$0")/.."

DATA=datasets/enwiki-2013
V=4206785
ROOT=0
PR_ITERS=10
THREADS="${THREADS:-1 2 4 8 16}"
PROCS="${PROCS:-1 2 4}"
TOTAL_THREADS="${TOTAL_THREADS:-16}"
mkdir -p results/logs

args_for() {
  case "$1" in
    bfs)      echo "$DATA/enwiki-2013.bin $V $ROOT" ;;
    cc)       echo "$DATA/enwiki-2013.bin $V" ;;
    sssp)     echo "$DATA/enwiki-2013-weighted.bin $V $ROOT" ;;
    pagerank) echo "$DATA/enwiki-2013.bin $V $PR_ITERS" ;;
    bc)       echo "$DATA/enwiki-2013.bin $V $ROOT" ;;
  esac
}

run() { # exp algo np threads
  local exp=$1 algo=$2 np=$3 t=$4
  local log="results/logs/${exp}_${algo}_np${np}_t${t}${REP:+_r$REP}.log"
  echo ">>> $exp $algo np=$np threads=$t"
  # time -v wraps each rank: gives wall time (incl. graph loading) and peak RSS
  OMP_NUM_THREADS=$t mpirun --bind-to none -np "$np" -x OMP_NUM_THREADS \
    /usr/bin/time -v ./toolkits/$algo $(args_for "$algo") > "$log" 2>&1
  grep 'exec_time' "$log" | tr '\n' ' '; echo
}

{ lscpu; echo; free -m; echo; uname -a; mpirun --version | head -1; g++ --version | head -1; } \
  > results/system_info.txt

if [[ "${SKIP_THREADS:-0}" != 1 ]]; then
  for t in $THREADS; do
    for algo in bfs cc sssp pagerank bc; do run threads "$algo" 1 "$t"; done
  done
fi

if [[ "${SKIP_MPI:-0}" != 1 ]]; then
  for np in $PROCS; do
    t=$(( TOTAL_THREADS / np ))
    for algo in bfs cc sssp pagerank bc; do run mpi "$algo" "$np" "$t"; done
  done
fi
echo "done"
