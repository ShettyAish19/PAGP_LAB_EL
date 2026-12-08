# GeminiGraph reproduction: project log

A complete record of what was done, why, and what was found. Final numbers are in `results/summary.md`
(generated). This file explains them and records the decisions behind them.

Paper: Zhu et al., *Gemini: A Computation-Centric Distributed Graph Processing System*, OSDI 2016.
Scope: correctness and single-machine performance of Gemini's five toolkit algorithms on a real
graph, run on a laptop. This is **not** a reproduction of the paper's distributed-cluster results.

---

## 1. Environment

| Component | Value |
|---|---|
| CPU | Intel Core i5-1340P: 4 P-cores (2 threads each) + 8 E-cores (1 thread each), 12 cores / 16 threads |
| How WSL2 sees it | 16 logical CPUs, reported as 8 cores × 2 threads, 1 NUMA node, 12 MiB L3 |
| RAM | 16 GB physical, ~7.6 GiB available to WSL2 |
| OS | Ubuntu 24.04 on WSL2 (Windows 11) |
| Toolchain | GCC 13.3, CMake 3.28.3, OpenMPI 4.1.6, Java 17, Maven 3.8.7 |
| GPU | Intel Iris Xe (not used; no CUDA) |

Note: earlier notes listed "8 physical cores". That is how WSL2 reports the CPU. The physical chip has 12 cores
(4 performance + 8 efficiency).

## 2. Dataset

**enwiki-2013** (Laboratory for Web Algorithmics, Univ. of Milan): the English Wikipedia link graph.
Vertices are articles; a directed edge is a link from one article to another.

| Property | Value |
|---|---|
| Vertices | 4,206,785 |
| Directed edges | 101,355,853 |
| Average degree | 24.09 |
| Max out-degree / in-degree | 8,104 / 431,795 |
| Vertices with no out-edges / no in-edges | 7,877 / 364,385 |
| Isolated vertices / self-loops | 3,460 / 44,239 |
| Largest weakly connected component | 4,203,294 vertices (99.92 %) |
| Reachable from a typical root | 3,748,462–3,748,464 (89.1 %), 52–53 BFS levels |

Download and conversion:
* Downloaded `enwiki-2013.graph`, `.properties`, `.md5sums` (WebGraph format); MD5 checks passed.
* Gemini reads a raw binary edge list with `VertexId = uint32_t`:
  8 bytes per edge unweighted, 12 bytes weighted (`float` weight).
* Java/Maven converters in `tools/webgraph-converter/`:
  `ConvertGraph.java` → `datasets/enwiki-2013/enwiki-2013.bin` (774 MiB) and
  `ConvertWeightedGraph.java` → `enwiki-2013-weighted.bin` (~1.13 GiB, **every weight = 1.0**).
* Which file each algorithm uses was checked against the source: SSSP uses `Graph<float>` (weighted file);
  BFS, CC, PageRank and BC use `Graph<Empty>` (unweighted file).

## 3. Code changes to GeminiGraph

| File | Change | Reason |
|---|---|---|
| `core/graph.hpp` | NUMA interleave mask only when `sockets > 1`, with a null check | Crashed under WSL2 |
| `core/graph.hpp` | `dealloc_vertex_array` uses `munmap` (was `numa_free`) | Arrays are allocated with `mmap`; mismatched free crashed |
| `core/graph.hpp` | Respect `OMP_NUM_THREADS` | Upstream always uses every CPU (`numa_num_configured_cpus()`) and calls `omp_set_num_threads` itself, so **`OMP_NUM_THREADS=4` was silently ignored. The first round of runs actually used 16 threads.** |
| `core/graph.hpp` | Skip `numa_run_on_node` when there is one NUMA node | On one node it only widens each thread's affinity to all CPUs, which undid `taskset` pinning. No behaviour change otherwise |
| `core/time.hpp` | `gettimeofday` → `clock_gettime(CLOCK_MONOTONIC)` | The wall clock jumps when WSL2 resyncs with the Windows host. This produced negative timings (CC −1.72 s, PageRank −1.11 s) |
| `toolkits/bc.cpp` | Guard `1/num_paths`, guard the final `(dep − inv)/inv`, print summary metrics | Unreachable vertices have 0 shortest paths, so the final step computed 0/0. **This was the cause of the `-nan` output.** The first patch fixed only the reciprocal. `bc_original.cpp` keeps the upstream version |

The algorithms themselves (BFS, CC, SSSP, PageRank and BC's traversal logic) are unchanged.

## 4. Tools and scripts written

| Path | Purpose |
|---|---|
| `tools/validate/reference.cpp` | Independent serial implementations (BFS, unit-weight SSSP, Brandes single-source BC, union-find WCC, PageRank with Gemini's exact formula) plus dataset statistics and the degree histogram |
| `tools/validate/pick_roots.cpp` | Reproducible random roots (out-degree > 0, seed 42) |
| `tools/validate/core_probe.c` | Fixed integer loop to measure single-thread speed of each logical CPU |
| `scripts/run_benchmarks.sh` | Thread sweep (1, 2, 4, 8, 16) and MPI sweep (1×16, 2×8, 4×4); `REP=n` adds repeat invocations |
| `scripts/repeat_runs.sh` | Two extra invocations of the 8- and 16-thread configurations |
| `scripts/improvements.sh` | Core probe, pinned 1-thread runs, multi-root runs, extra 1/2/4-thread invocations |
| `scripts/check_logs.sh` | Lists every log and its run count (complete = 6) |
| `scripts/show_affinity.sh` | Shows the allowed CPUs of each running Gemini thread (used to confirm pinning) |
| `scripts/analyze.py` | Parses logs → `results/summary.csv`, `results/summary.md`, `results/figures/*.png` |

## 5. Methodology

* **Invocation**: `OMP_NUM_THREADS=T mpirun --bind-to none -np P /usr/bin/time -v ./toolkits/<algo> …`.
  `--bind-to none` stops OpenMPI's default core binding from squeezing all threads onto one core.
  `/usr/bin/time -v` gives wall time and peak memory per process.
* **Repetitions**: each toolkit runs its algorithm 6 times per invocation. Run 1 is a warm-up and is excluded.
  Every thread-sweep configuration was invoked 3 times, giving **15 measured runs**. MPI configurations: 1 invocation (5 runs).
* **Timing**: `exec_time` printed by Gemini covers the algorithm only. Load time = wall time − sum of the 6 runs
  (file read, partitioning, CSR/CSC construction, MPI start-up).
* **Parameters**: root vertex 0 for BFS, SSSP and BC (plus 4 random roots in the root study); PageRank with 10 iterations, d = 0.85.
* **Validation**: every result is compared with the serial reference on the full graph.

## 6. Results

### 6.1 Correctness: all five algorithms validated

| Algorithm | Gemini | Serial reference |
|---|---|---|
| BFS | 3,748,464 vertices reached | 3,748,464 |
| CC | 3,477 components | 3,477 **weakly** connected components (1 giant + 3,462 singletons + 14 small) |
| SSSP | farthest vertex 3943630, distance 52 | same |
| PageRank | Σ = 4,195,321.871223, top vertex 2038044 = 12224.624010 | Σ = 4,195,321.871194 (floating-point summation order), same top vertex |
| BC | Σδ = 23,019,244, δ(root) = 3,748,463, no NaN | identical |

All 4 additional roots also match the reference for BFS, SSSP and BC.

What the algorithms actually compute:
* **CC** loads the graph with `load_undirected_from_directed`, so it computes *weakly* connected components.
* **BC** is Brandes' *single-source* dependency δ(v) from one root, not all-pairs betweenness.
  Checks: δ(root) = reached − 1, and Σδ = sum of BFS distances (mean 6.14 hops).
* **SSSP** with unit weights is a BFS hop count; 52 is the eccentricity of vertex 0.
* **PageRank** is unnormalised (each vertex starts with rank 1, so Σ ≈ |V|). The sum is below |V| because rank
  leaks from the 7,877 vertices with no out-edges. It runs a fixed 10 iterations and does not test for convergence;
  the mean change falls from 1.17 to 0.0058.

### 6.2 Thread scaling (1 MPI process, 15 runs per point; mean in seconds)

| Algorithm | 1 | 2 | 4 | 8 | 16 | Speedup @8 | Speedup @16 |
|---|---|---|---|---|---|---|---|
| BFS | 1.284 | 0.628 | 0.409 | **0.236** | 0.737 ± 0.668 | 5.45× | 1.74× |
| CC (WCC) | 7.276 | 3.791 | 2.120 | 1.163 | **0.938** | 6.26× | 7.76× |
| SSSP | 3.204 | 1.827 | 0.961 | **0.572** | 0.846 | 5.60× | 3.79× |
| PageRank | 9.233 | 5.375 | 2.933 | 1.792 | **1.378** | 5.15× | 6.70× |
| BC | 3.551 | 1.907 | 1.156 | **0.636** | 1.179 ± 0.727 | 5.58× | 3.01× |

Parallel efficiency: 86–102 % at 2 threads, 77–86 % at 4, 64–78 % at 8.

### 6.3 MPI processes on one machine (16 threads in total)
2×8 and 4×4 give 0.66–1.19× the speed of 1×16. Splitting the graph into partitions on one machine adds
message passing and memory (up to 2.5 GiB total for SSSP 4×4) with no extra hardware behind it.

### 6.4 Cost breakdown (8 threads)
Peak memory is ~1.0–1.1 GiB for the unweighted algorithms and 1.8 GiB for SSSP (weighted edges).
Loading takes 10–50 s, more than an order of magnitude longer than any algorithm run.

### 6.5 Gemini vs. serial reference
Gemini's best time beats the simple serial code by 12.6× (BFS), 9.0× (BC), 5.2× (SSSP), 5.0× (PageRank),
but only **1.6× for CC**. The serial CC uses union-find, an algorithmically cheaper method than Gemini's label
propagation. Compare McSherry et al., "Scalability! But at what COST?" (HotOS 2015).

### 6.6 Follow-up experiments
1. **Stronger 1/2/4-thread baseline.** The first sweep (1 invocation) showed >100 % efficiency at 2–4 threads
   (e.g. CC 117 %). With 3 invocations the curves are smooth and efficiency is ≤ 102 %.
   The earlier "superlinear" speedup came from one unusually fast invocation, not from the hardware.
   Invocations of the same configuration can differ a lot. For BFS at 4 threads, the first invocation averaged 0.30 s
   but the pooled mean of 3 invocations is 0.41 s. One invocation is not enough on this machine.
2. **Several roots.** All 5 roots reach the same 89.1 % of the graph in 52–53 levels. BFS times vary by 7 %
   (0.235–0.252 s), BC by 10 %, SSSP by up to 33 % (one root at 0.71 s against ~0.54 s). Conclusions based on root 0
   are therefore representative.
3. **Core pinning (P-core vs E-core hypothesis).** `taskset` pinning works (confirmed with `scripts/show_affinity.sh`).
   However the core probe found no logical CPU that is consistently faster or slower: the spread between CPUs
   (0.05 s) is smaller than one CPU's round-to-round noise (0.13 s). Pinned 1-thread runs on the "fastest"
   (5) and "slowest" (9) CPU differ from the unpinned runs by −8 % to +17 % in both directions, with no consistent
   pattern: the "slowest" CPU was actually faster for BFS, CC and PageRank. **Conclusion: Hyper-V moves WSL2's virtual CPUs across
   physical cores, so P- versus E-core placement cannot be controlled or observed from inside WSL2.** The E-core
   explanation is neither confirmed nor needed, since the anomaly it was meant to explain disappeared with more repetitions.

## 7. Conclusions

Supported by the data:
* Gemini's five algorithms produce correct results on a 101M-edge real graph. This was checked exactly against independent code from 5 roots.
* Shared-memory parallelism gives 5.2–6.3× speedup on 8 threads. Scaling is near-linear to 2 threads and
  sub-linear beyond.
* **8 threads is the best and most stable configuration** for the traversal algorithms (BFS, SSSP, BC).
  At 16 threads their run times split into a fast and a slow group (figure 06).
* Algorithms that process every edge in every iteration (CC, PageRank) still gain from 16 threads.
* Running several MPI processes on one machine does not help.
* Graph loading costs far more than computation for one-shot queries.

Plausible but not measured (state as hypotheses):
* Sub-linear scaling comes from memory-bandwidth limits. No hardware counters are available under WSL2.
* The 16-thread instability comes from contention with the Windows host and Gemini's communication threads.

## 8. Limitations
* One laptop under WSL2 (virtualised, shared with Windows). This is not the paper's cluster, so absolute
  numbers are not comparable with the paper.
* Unit weights for SSSP; single-source BC; fixed 10 PageRank iterations.
* One dataset. MPI configurations have 5 runs each; thread configurations have 15.
* Load times depend on the OS file cache and were not controlled.

## 9. Mistakes and problems along the way (kept for honesty)
* The first runs used `OMP_NUM_THREADS=4`, but Gemini ignored it (see §3). Those numbers were 16-thread results.
* Negative timings came from the wall-clock timer; fixed with a monotonic clock.
* The first SSSP attempt used the unweighted file; SSSP needs the weighted file.
* The first BC attempt omitted the root argument.
* One repeat batch was launched with broken shell quoting and restarted a full sweep. It was stopped and its
  4 partial logs were deleted; no earlier results were affected.

## 10. Reproduce everything (inside WSL2, repository root)

```bash
make -j8
g++ -O3 -march=native -std=c++17 -o tools/validate/reference tools/validate/reference.cpp
./tools/validate/reference datasets/enwiki-2013/enwiki-2013.bin 4206785 0 10 results/degree_hist.csv \
    | tee results/logs/reference.log
./scripts/run_benchmarks.sh      # thread + MPI sweeps          (~25 min)
./scripts/repeat_runs.sh         # extra 8/16-thread invocations (~10 min)
./scripts/improvements.sh        # probe, pinning, roots, extra 1/2/4-thread invocations (~45 min)
./scripts/check_logs.sh          # every log should show 6 runs
python3 scripts/analyze.py       # needs matplotlib for figures
```

## 11. Output files

| Path | Content |
|---|---|
| `results/summary.md` | All tables (thread, MPI, serial comparison, validation, probe, pinning, roots) |
| `results/summary.csv` | One row per configuration, including every raw run time |
| `results/README.md` | Short guide to the results and code changes |
| `results/logs/` | Raw output of every run |
| `results/system_info.txt` | lscpu, memory, kernel and compiler versions |
| `results/core_probe.csv`, `results/roots.txt`, `results/degree_hist.csv` | Follow-up data |
| `results/figures/01`–`11` | Time vs threads, speedup, efficiency, MPI scaling, cost breakdown, variability, BFS frontier, PageRank convergence, degree distribution, core probe, multiple roots |
