# GeminiGraph on enwiki-2013: results

The full record of the project (setup, dataset, code changes, method, all results, conclusions, limitations)
is in [`../PROJECT_LOG.md`](../PROJECT_LOG.md). Everything here is produced by the scripts in `scripts/` and `tools/validate/`.
The follow-up experiments (core probe, pinning, multiple roots, extra baseline runs) are run by `./scripts/improvements.sh`.
`summary.md` has the full tables and `summary.csv` the same data plus every raw run time.

## How to reproduce (from the repository root, inside WSL2)

```bash
make -j8                                                     # build the 5 toolkits
g++ -O3 -march=native -std=c++17 -o tools/validate/reference tools/validate/reference.cpp
./tools/validate/reference datasets/enwiki-2013/enwiki-2013.bin 4206785 0 10 results/degree_hist.csv \
    | tee results/logs/reference.log                         # serial reference + dataset statistics
./scripts/run_benchmarks.sh                                  # thread sweep 1-16 + MPI 1x16, 2x8, 4x4  (~25 min)
./scripts/repeat_runs.sh                                     # 2 more invocations of the 8 and 16 thread configs (~10 min)
./scripts/check_logs.sh                                      # every log should show 6 runs
python3 scripts/analyze.py                                   # tables + figures (figures need matplotlib)
```

If matplotlib is missing in WSL: `python3 -m venv ~/venv && ~/venv/bin/pip install matplotlib`
and run `~/venv/bin/python scripts/analyze.py`.

## Changes made to the code

| File | Change | Why |
|---|---|---|
| `core/time.hpp` | `gettimeofday` → `clock_gettime(CLOCK_MONOTONIC)` | The wall clock jumps when WSL2 resyncs with Windows. This produced the negative times (-1.72 s CC, -1.11 s PageRank). |
| `core/graph.hpp` | Honour `OMP_NUM_THREADS` | Upstream sets `threads = numa_num_configured_cpus()` and calls `omp_set_num_threads` itself. `OMP_NUM_THREADS=4` was silently ignored, so all earlier runs used 16 threads. |
| `core/graph.hpp` | NUMA guard, `munmap` in `dealloc_vertex_array` | WSL2 compatibility (made earlier). |
| `core/graph.hpp` | Skip `numa_run_on_node` when there is one NUMA node | Otherwise each thread's affinity is reset to all CPUs, undoing `taskset` pinning. |
| `toolkits/bc.cpp` | Guard `1/num_paths` **and** the final `(dep - inv)/inv` | Unreachable vertices have 0 paths. The final step computed 0/0 = NaN, which was the source of the `-nan` output. BC also now prints summary metrics for validation. |

## Interpretation notes

* **CC computes weakly connected components.** It loads the graph with `load_undirected_from_directed`.
  The 3,477 components are 1 giant component (4,203,294 vertices, 99.92 %) plus 3,476 tiny ones (3,462 singletons).
* **BC is single-source.** `toolkits/bc` computes Brandes' dependency δ(v) from one root (vertex 0), not
  all-pairs betweenness. Sanity check: δ(root) = reached − 1 = 3,748,463, and Σδ = 23,019,244 = the sum of
  BFS distances from the root (mean distance 6.14 hops).
* **SSSP uses unit weights**, so it equals BFS hop distance. The reference BFS gives the same farthest vertex (3943630 at distance 52).
* **PageRank is unnormalised.** Each vertex starts with rank 1, so the sum is ≈ |V|. It is 4,195,322 instead of 4,206,785
  because rank leaks out of the 7,877 vertices with no out-edges. The run uses 10 fixed iterations and no convergence threshold.
* **Hardware topology.** The i5-1340P has 4 P-cores (2 threads each) and 8 E-cores (1 thread each), 12 cores and 16 threads in all.
  WSL2 reports it as 8 cores × 2 threads, so "8 physical cores" in the figures is the topology WSL2 reports.
* **16 threads is unstable.** Running on every logical CPU competes with the Windows host and Gemini's own
  communication threads, so run times split into a fast and a slow group (`figures/06_run_variability.png`).
  8 threads is the most reliable configuration.
* **Loading time** is the wall time minus the 6 algorithm runs. It covers reading the binary, partitioning, building CSR/CSC and MPI start-up.
  It is 10–50 s and dominates end-to-end time.
