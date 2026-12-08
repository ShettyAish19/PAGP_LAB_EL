#!/usr/bin/env bash
# Show the CPUs each running Gemini toolkit thread is allowed to use (checks that pinning holds).
for pid in $(pgrep -f '^\./toolkits/'); do
  echo "pid $pid: $(tr '\0' ' ' < /proc/$pid/cmdline)"
  for t in /proc/$pid/task/*; do
    echo "  thread $(basename "$t"): $(grep Cpus_allowed_list "$t/status" | cut -f2)"
  done
done
