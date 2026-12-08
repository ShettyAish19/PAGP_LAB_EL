// Serial reference implementations used to validate GeminiGraph's outputs.
// Reads the same unweighted binary edge list (uint32 src, uint32 dst).
//
// Build: g++ -O3 -march=native -std=c++17 -o tools/validate/reference tools/validate/reference.cpp
// Usage: reference <edges.bin> <vertices> <root> <pr_iterations> [degree_csv]
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cmath>
#include <vector>
#include <chrono>
#include <algorithm>
#include <map>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

typedef uint32_t VertexId;
struct Edge { VertexId src, dst; };

static double now() {
  return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();
}

int main(int argc, char ** argv) {
  if (argc < 5) {
    fprintf(stderr, "usage: %s <edges.bin> <vertices> <root> <pr_iterations> [degree_csv]\n", argv[0]);
    return 1;
  }
  const VertexId N = (VertexId)strtoul(argv[2], nullptr, 10);
  const VertexId root = (VertexId)strtoul(argv[3], nullptr, 10);
  const int iterations = atoi(argv[4]);

  int fd = open(argv[1], O_RDONLY);
  if (fd < 0) { perror("open"); return 1; }
  struct stat st; fstat(fd, &st);
  const uint64_t E = st.st_size / sizeof(Edge);
  const Edge * edges = (const Edge *)mmap(nullptr, st.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
  if (edges == MAP_FAILED) { perror("mmap"); return 1; }

  double t = now();
  std::vector<uint64_t> off(N + 1, 0);
  std::vector<uint32_t> indeg(N, 0);
  uint64_t self_loops = 0;
  for (uint64_t i = 0; i < E; i++) {
    off[edges[i].src + 1]++;
    indeg[edges[i].dst]++;
    if (edges[i].src == edges[i].dst) self_loops++;
  }
  for (VertexId v = 0; v < N; v++) off[v + 1] += off[v];
  std::vector<VertexId> adj(E);
  {
    std::vector<uint64_t> pos(off.begin(), off.end() - 1);
    for (uint64_t i = 0; i < E; i++) adj[pos[edges[i].src]++] = edges[i].dst;
  }
  printf("ref_build_csr_time=%lf\n", now() - t);

  // ---------------- dataset statistics ----------------
  {
    uint64_t max_out = 0, max_in = 0, zero_out = 0, zero_in = 0, isolated = 0;
    std::map<uint64_t, uint64_t> out_hist, in_hist;
    for (VertexId v = 0; v < N; v++) {
      uint64_t od = off[v + 1] - off[v], id = indeg[v];
      max_out = std::max(max_out, od); max_in = std::max(max_in, id);
      if (od == 0) zero_out++;
      if (id == 0) zero_in++;
      if (od == 0 && id == 0) isolated++;
      out_hist[od]++; in_hist[id]++;
    }
    printf("stat_vertices=%u\nstat_edges=%lu\nstat_avg_degree=%lf\n", N, E, (double)E / N);
    printf("stat_max_out_degree=%lu\nstat_max_in_degree=%lu\n", max_out, max_in);
    printf("stat_zero_out_degree=%lu\nstat_zero_in_degree=%lu\nstat_isolated=%lu\nstat_self_loops=%lu\n",
           zero_out, zero_in, isolated, self_loops);
    if (argc > 5) {
      FILE * f = fopen(argv[5], "w");
      fprintf(f, "kind,degree,count\n");
      for (auto & kv : out_hist) fprintf(f, "out,%lu,%lu\n", kv.first, kv.second);
      for (auto & kv : in_hist) fprintf(f, "in,%lu,%lu\n", kv.first, kv.second);
      fclose(f);
    }
  }

  // ---------------- BFS / SSSP (unit weights) / BC forward ----------------
  t = now();
  std::vector<int32_t> dist(N, -1);
  std::vector<double> sigma(N, 0.0);
  std::vector<VertexId> order; order.reserve(N);
  dist[root] = 0; sigma[root] = 1.0; order.push_back(root);
  std::vector<uint64_t> level_size;
  size_t head = 0;
  while (head < order.size()) {
    size_t level_end = order.size();
    level_size.push_back(level_end - head);
    for (; head < level_end; head++) {
      VertexId v = order[head];
      for (uint64_t i = off[v]; i < off[v + 1]; i++) {
        VertexId w = adj[i];
        if (dist[w] < 0) { dist[w] = dist[v] + 1; order.push_back(w); }
        if (dist[w] == dist[v] + 1) sigma[w] += sigma[v];
      }
    }
  }
  double bfs_time = now() - t;
  VertexId max_v = root;
  for (VertexId v = 0; v < N; v++) if (dist[v] >= 0 && dist[v] > dist[max_v]) max_v = v;
  printf("ref_bfs_time=%lf\n", bfs_time);
  printf("ref_bfs_found=%zu\n", order.size());
  printf("ref_bfs_levels=%zu\n", level_size.size());
  size_t peak = std::max_element(level_size.begin(), level_size.end()) - level_size.begin();
  printf("ref_bfs_peak_level=%zu ref_bfs_peak_size=%lu\n", peak, level_size[peak]);
  printf("ref_sssp_max_distance[%u]=%d\n", max_v, dist[max_v]);

  // ---------------- BC backward (Brandes single-source dependency) ----------------
  t = now();
  std::vector<double> delta(N, 0.0);
  for (size_t k = order.size(); k-- > 0;) {
    VertexId v = order[k];
    for (uint64_t i = off[v]; i < off[v + 1]; i++) {
      VertexId w = adj[i];
      if (dist[w] == dist[v] + 1) delta[v] += sigma[v] / sigma[w] * (1.0 + delta[w]);
    }
  }
  double bc_time = now() - t + bfs_time;
  printf("ref_bc_time=%lf\n", bc_time);
  for (VertexId v = 0; v < 20 && v < N; v++) printf("ref_bc %lf %lf\n", delta[v], sigma[v]);
  {
    double dep_sum = 0; VertexId mv = root;
    for (VertexId v = 0; v < N; v++) { dep_sum += delta[v]; if (delta[v] > delta[mv]) mv = v; }
    printf("ref_bc_reached=%zu ref_bc_dep_sum=%lf ref_bc_max[%u]=%lf\n", order.size(), dep_sum, mv, delta[mv]);
  }

  // ---------------- Weakly connected components (union-find) ----------------
  t = now();
  std::vector<VertexId> parent(N);
  for (VertexId v = 0; v < N; v++) parent[v] = v;
  auto find = [&](VertexId x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
  };
  for (uint64_t i = 0; i < E; i++) {
    VertexId a = find(edges[i].src), b = find(edges[i].dst);
    if (a != b) { if (a < b) parent[b] = a; else parent[a] = b; }
  }
  std::vector<uint32_t> comp_size(N, 0);
  uint64_t comps = 0, largest = 0, singletons = 0;
  for (VertexId v = 0; v < N; v++) comp_size[find(v)]++;
  for (VertexId v = 0; v < N; v++) if (comp_size[v]) {
    comps++; largest = std::max<uint64_t>(largest, comp_size[v]);
    if (comp_size[v] == 1) singletons++;
  }
  printf("ref_cc_time=%lf\n", now() - t);
  printf("ref_wcc_components=%lu ref_wcc_largest=%lu ref_wcc_singletons=%lu\n", comps, largest, singletons);

  // ---------------- PageRank (same formulation as toolkits/pagerank.cpp) ----------------
  t = now();
  const double d = 0.85;
  std::vector<double> curr(N), next(N);
  for (VertexId v = 0; v < N; v++) {
    uint64_t od = off[v + 1] - off[v];
    curr[v] = od > 0 ? 1.0 / od : 1.0;
  }
  for (int it = 0; it < iterations; it++) {
    std::fill(next.begin(), next.end(), 0.0);
    for (VertexId v = 0; v < N; v++)
      for (uint64_t i = off[v]; i < off[v + 1]; i++) next[adj[i]] += curr[v];
    for (VertexId v = 0; v < N; v++) {
      next[v] = 1 - d + d * next[v];
      uint64_t od = off[v + 1] - off[v];
      if (it != iterations - 1 && od > 0) next[v] /= od;
    }
    std::swap(curr, next);
  }
  double pr_sum = 0; VertexId pr_max = 0;
  for (VertexId v = 0; v < N; v++) { pr_sum += curr[v]; if (curr[v] > curr[pr_max]) pr_max = v; }
  printf("ref_pr_time=%lf\n", now() - t);
  printf("ref_pr_sum=%lf ref_pr_max[%u]=%lf\n", pr_sum, pr_max, curr[pr_max]);
  return 0;
}
