# GeminiGraph on enwiki-2013: benchmark summary

Times in seconds: mean ± std over all measured runs (each invocation runs 6 times; its first, warm-up run is excluded). The Runs column gives the number of measured runs pooled per configuration (5 per invocation).

## Thread scaling (1 MPI process)

| Algorithm | Threads | Runs | Mean (s) | Std (s) | CV % | Speedup | Efficiency % | Load (s) | Peak RSS (MiB) |
|---|---|---|---|---|---|---|---|---|---|
| BFS | 1 | 15 | 1.2842 | 0.1632 | 12.7 | 1.00 | 100 | 32.4 | 1010 |
| BFS | 2 | 15 | 0.6278 | 0.0653 | 10.4 | 2.05 | 102 | 34.1 | 1010 |
| BFS | 4 | 15 | 0.4091 | 0.0933 | 22.8 | 3.14 | 78 | 30.2 | 1011 |
| BFS | 8 | 15 | 0.2358 | 0.0222 | 9.4 | 5.45 | 68 | 14.8 | 1010 |
| BFS | 16 | 15 | 0.7372 | 0.6679 | 90.6 | 1.74 | 11 | 13.9 | 1011 |
| CC (WCC) | 1 | 15 | 7.2762 | 0.3312 | 4.6 | 1.00 | 100 | 39.0 | 1030 |
| CC (WCC) | 2 | 15 | 3.7906 | 0.5879 | 15.5 | 1.92 | 96 | 28.8 | 1031 |
| CC (WCC) | 4 | 15 | 2.1200 | 0.4576 | 21.6 | 3.43 | 86 | 29.1 | 1030 |
| CC (WCC) | 8 | 15 | 1.1632 | 0.0665 | 5.7 | 6.26 | 78 | 29.9 | 1030 |
| CC (WCC) | 16 | 15 | 0.9380 | 0.1069 | 11.4 | 7.76 | 48 | 22.0 | 1031 |
| SSSP | 1 | 15 | 3.2042 | 0.1423 | 4.4 | 1.00 | 100 | 38.1 | 1796 |
| SSSP | 2 | 15 | 1.8270 | 0.2530 | 13.8 | 1.75 | 88 | 28.7 | 1797 |
| SSSP | 4 | 15 | 0.9608 | 0.1548 | 16.1 | 3.34 | 83 | 15.9 | 1796 |
| SSSP | 8 | 15 | 0.5717 | 0.0950 | 16.6 | 5.60 | 70 | 13.7 | 1796 |
| SSSP | 16 | 15 | 0.8455 | 0.2019 | 23.9 | 3.79 | 24 | 11.7 | 1796 |
| PageRank | 1 | 15 | 9.2326 | 0.5278 | 5.7 | 1.00 | 100 | 24.2 | 1086 |
| PageRank | 2 | 15 | 5.3747 | 0.3346 | 6.2 | 1.72 | 86 | 22.3 | 1086 |
| PageRank | 4 | 15 | 2.9327 | 0.6530 | 22.3 | 3.15 | 79 | 26.4 | 1086 |
| PageRank | 8 | 15 | 1.7924 | 0.2901 | 16.2 | 5.15 | 64 | 17.2 | 1086 |
| PageRank | 16 | 15 | 1.3775 | 0.1349 | 9.8 | 6.70 | 42 | 11.8 | 1086 |
| BC | 1 | 15 | 3.5511 | 0.3096 | 8.7 | 1.00 | 100 | 36.5 | 1096 |
| BC | 2 | 15 | 1.9066 | 0.3479 | 18.2 | 1.86 | 93 | 20.3 | 1095 |
| BC | 4 | 15 | 1.1556 | 0.1104 | 9.6 | 3.07 | 77 | 19.6 | 1095 |
| BC | 8 | 15 | 0.6361 | 0.0375 | 5.9 | 5.58 | 70 | 15.7 | 1095 |
| BC | 16 | 15 | 1.1788 | 0.7265 | 61.6 | 3.01 | 19 | 12.5 | 1095 |

## MPI process scaling (single machine, 16 threads total)

| Algorithm | Processes × threads | Mean (s) | Std (s) | Speedup vs 1 proc | Load (s) | Total RSS (MiB) |
|---|---|---|---|---|---|---|
| BFS | 1 × 16 | 0.9541 | 0.1672 | 1.00 | 16.6 | 1011 |
| BFS | 2 × 8 | 0.7993 | 0.0703 | 1.19 | 19.2 | 1215 |
| BFS | 4 × 4 | 1.2262 | 0.1995 | 0.78 | 11.5 | 764 |
| CC (WCC) | 1 × 16 | 0.9573 | 0.0105 | 1.00 | 31.9 | 1030 |
| CC (WCC) | 2 × 8 | 1.0868 | 0.0256 | 0.88 | 20.9 | 1178 |
| CC (WCC) | 4 × 4 | 1.3980 | 0.1452 | 0.68 | 12.7 | 1494 |
| SSSP | 1 × 16 | 1.0379 | 0.0541 | 1.00 | 17.4 | 1796 |
| SSSP | 2 × 8 | 0.9672 | 0.0629 | 1.07 | 20.4 | 2045 |
| SSSP | 4 × 4 | 1.0940 | 0.0541 | 0.95 | 11.9 | 2484 |
| PageRank | 1 × 16 | 1.4551 | 0.0185 | 1.00 | 13.5 | 1086 |
| PageRank | 2 × 8 | 1.6350 | 0.1265 | 0.89 | 19.8 | 1337 |
| PageRank | 4 × 4 | 2.2196 | 0.2988 | 0.66 | 7.9 | 1745 |
| BC | 1 × 16 | 1.8284 | 0.0784 | 1.00 | 14.1 | 1095 |
| BC | 2 × 8 | 1.5889 | 0.0414 | 1.15 | 11.2 | 676 |
| BC | 4 × 4 | 2.0059 | 0.2731 | 0.91 | 11.4 | 1289 |

## Serial reference (independent single-thread implementation)

| Algorithm | Serial reference time (s) | Gemini best mean (s) | Gemini speedup over serial |
|---|---|---|---|
| BFS | 2.966 | 0.2358 | 12.58× |
| CC (WCC) | 1.535 | 0.9380 | 1.64× |
| SSSP | 2.966 | 0.5717 | 5.19× |
| PageRank | 6.875 | 1.3775 | 4.99× |
| BC | 5.736 | 0.6361 | 9.02× |

Note: the serial SSSP reference is a BFS (all weights are 1.0).

## Correctness validation (Gemini vs serial reference)

| Algorithm | Metric | Gemini | Reference | Match |
|---|---|---|---|---|
| BFS | vertices reached | 3748464 | 3748464 | yes |
| CC | weakly connected components | 3477 | 3477 | yes |
| SSSP | farthest vertex, distance | 3943630, 52.000000 | 3943630, 52 | yes |
| PageRank | rank sum | 4195321.871223 | 4195321.871194 | yes |
| PageRank | top vertex, rank | 2038044, 12224.624010 | 2038044, 12224.624010 | yes |
| BC | sum of dependencies | 23019244.000001 | 23019244.000001 | yes |
| BC | max dependency vertex, value | 0, 3748463.000000 | 0, 3748463.000000 | yes |

## Core probe (fixed integer loop pinned to each logical CPU, 3 rounds)

Range 1.900-2.401 s. Mean spread *within* a CPU across rounds: 0.132 s; spread *between* CPU means: 0.052 s. A between-CPU spread no larger than the within-CPU noise means no logical CPU is consistently slower, i.e. WSL2 vCPUs are not tied to P- or E-cores.

| CPU | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mean (s) | 2.144 | 2.090 | 2.054 | 2.051 | 2.058 | 1.983 | 2.061 | 2.002 | 2.101 | 2.180 | 2.140 | 2.069 | 2.075 | 2.126 | 2.085 | 2.034 |

## 1-thread runs pinned to a single logical CPU

| Algorithm | Pinned CPU | Mean (s) | Std (s) | Unpinned 1-thread mean (s) |
|---|---|---|---|---|
| BC | 5 | 3.2583 | 0.1368 | 3.5511 |
| BC | 9 | 3.2517 | 0.0676 | 3.5511 |
| BFS | 5 | 1.4336 | 0.1647 | 1.2842 |
| BFS | 9 | 1.2658 | 0.0703 | 1.2842 |
| CC (WCC) | 5 | 7.2160 | 0.4887 | 7.2762 |
| CC (WCC) | 9 | 6.6658 | 0.5428 | 7.2762 |
| PageRank | 5 | 9.3689 | 0.4864 | 9.2326 |
| PageRank | 9 | 8.9590 | 0.2236 | 9.2326 |
| SSSP | 5 | 3.3922 | 0.7395 | 3.2042 |
| SSSP | 9 | 3.7617 | 0.2118 | 3.2042 |

## BFS / SSSP / BC from several roots (8 threads, 5 measured runs each)

Roots: vertex 0 plus 4 random vertices with out-degree > 0 (seed 42).

| Root | Reached | BFS levels | BFS (s) | SSSP (s) | BC (s) | Results match reference |
|---|---|---|---|---|---|---|
| 0 | 3,748,464 (89.1%) | 53 | 0.2347 ± 0.0051 | 0.5416 ± 0.0035 | 0.6240 ± 0.0111 | yes |
| 1575610 | 3,748,462 (89.1%) | 53 | 0.2434 ± 0.0124 | 0.5604 ± 0.0423 | 0.6498 ± 0.0152 | yes |
| 3350885 | 3,748,463 (89.1%) | 53 | 0.2518 ± 0.0081 | 0.5336 ± 0.0107 | 0.6875 ± 0.0135 | yes |
| 3999450 | 3,748,462 (89.1%) | 52 | 0.2481 ± 0.0053 | 0.5340 ± 0.0235 | 0.6570 ± 0.0109 | yes |
| 771671 | 3,748,462 (89.1%) | 53 | 0.2495 ± 0.0099 | 0.7093 ± 0.0274 | 0.6448 ± 0.0131 | yes |
