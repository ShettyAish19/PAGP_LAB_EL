#!/usr/bin/env bash
# Print every benchmark log with its number of recorded runs (complete = 6).
cd "$(dirname "$0")/../results/logs"
pgrep -fa 'toolkits/|mpirun' || echo "no benchmark processes running"
for f in threads_*.log mpi_*.log; do
  printf '%-36s %s runs  %s\n' "$f" "$(grep -c exec_time "$f")" "$(date -r "$f" +%H:%M)"
done
