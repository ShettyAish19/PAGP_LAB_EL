// Pick reproducible random traversal roots: vertices with out-degree > 0, fixed seed.
// Build: g++ -O2 -std=c++17 -o tools/validate/pick_roots tools/validate/pick_roots.cpp
// Usage: pick_roots <edges.bin> <vertices> <count> [seed]
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <random>
#include <vector>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

int main(int argc, char ** argv) {
  if (argc < 4) { fprintf(stderr, "usage: %s <edges.bin> <vertices> <count> [seed]\n", argv[0]); return 1; }
  uint32_t n = strtoul(argv[2], nullptr, 10);
  int count = atoi(argv[3]);
  unsigned seed = argc > 4 ? strtoul(argv[4], nullptr, 10) : 42;
  int fd = open(argv[1], O_RDONLY);
  if (fd < 0) { perror("open"); return 1; }
  struct stat st; fstat(fd, &st);
  const uint32_t * e = (const uint32_t *)mmap(nullptr, st.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
  std::vector<char> has_out(n, 0);
  for (uint64_t i = 0; i < (uint64_t)st.st_size / 8; i++) has_out[e[2 * i]] = 1;
  std::mt19937 rng(seed);
  std::uniform_int_distribution<uint32_t> dist(1, n - 1);
  for (int k = 0; k < count;) {
    uint32_t v = dist(rng);
    if (has_out[v]) { printf("%u\n", v); k++; }
  }
  return 0;
}
