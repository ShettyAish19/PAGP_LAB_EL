// Single-thread CPU speed probe: a fixed chain of dependent integer operations.
// Run pinned to each logical CPU (taskset -c N) to see whether some CPUs are
// slower (e.g. Intel E-cores vs P-cores). Prints elapsed seconds.
// Build: gcc -O2 -o tools/validate/core_probe tools/validate/core_probe.c
#include <stdio.h>
#include <stdint.h>
#include <time.h>

int main(void) {
  struct timespec a, b;
  uint64_t x = 88172645463325252ULL;
  clock_gettime(CLOCK_MONOTONIC, &a);
  for (long i = 0; i < 400000000L; i++) {  // xorshift64: each step depends on the last
    x ^= x << 13; x ^= x >> 7; x ^= x << 17;
  }
  clock_gettime(CLOCK_MONOTONIC, &b);
  printf("%.4f %lu\n", (b.tv_sec - a.tv_sec) + (b.tv_nsec - a.tv_nsec) / 1e9, (unsigned long)(x & 1));
  return 0;
}
