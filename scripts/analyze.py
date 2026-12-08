#!/usr/bin/env python3
"""Parse GeminiGraph benchmark logs into CSV tables, a markdown summary and figures.

Usage:  python3 scripts/analyze.py            (run from the repository root)
Needs matplotlib only for the figures; the CSV/markdown part is stdlib-only.
"""
import csv
import os
import re
import statistics as st
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "results"
LOGS = RES / "logs"
FIG = RES / "figures"
ALGOS = ["bfs", "cc", "sssp", "pagerank", "bc"]
NAMES = {"bfs": "BFS", "cc": "CC (WCC)", "sssp": "SSSP", "pagerank": "PageRank", "bc": "BC"}
# Reference categorical palette, slots 1-5 in fixed order (validated for adjacent pairs)
COLORS = {"bfs": "#257de0", "cc": "#f47230", "sssp": "#00b894", "pagerank": "#f2a600", "bc": "#ee7fac"}
TEXT, TEXT2, GRID = "#191919", "#666666", "#e5e5e5"

LOG_RE = re.compile(r"(threads|mpi)_(\w+?)_np(\d+)_t(\d+)(?:_r\d+)?\.log$")


def parse_wall(s):
    parts = [float(p) for p in s.strip().split(":")]
    sec = 0.0
    for p in parts:
        sec = sec * 60 + p
    return sec


def parse_log(path):
    text = path.read_text(errors="replace")
    execs = [float(x) for x in re.findall(r"exec_time=([\d.eE+-]+)\(s\)", text)]
    walls = [parse_wall(x) for x in re.findall(r"Elapsed \(wall clock\) time .*?: ([\d:.]+)", text)]
    rss = [int(x) for x in re.findall(r"Maximum resident set size \(kbytes\): (\d+)", text)]
    return text, execs, walls, rss


def summarize():
    # group repeated invocations (…_r2.log, …_r3.log) of the same configuration
    groups = {}
    for path in sorted(LOGS.glob("*.log")):
        m = LOG_RE.match(path.name)
        if not m:
            continue
        key = (m.group(1), m.group(2), int(m.group(3)), int(m.group(4)))
        text, execs, walls, rss = parse_log(path)
        if len(execs) < 2:
            print(f"warning: {path.name} has {len(execs)} timings, skipped")
            continue
        groups.setdefault(key, []).append((execs, walls, rss))
    rows = []
    for (exp, algo, np_, t), invs in groups.items():
        measured = [x for execs, _, _ in invs for x in execs[1:]]  # first run of each invocation is a warm-up
        warm = [execs[0] for execs, _, _ in invs]
        loads = [max(w) - sum(e) for e, w, _ in invs if w]  # loading + partitioning + MPI startup
        rows.append({
            "experiment": exp, "algorithm": algo, "processes": np_, "threads_per_proc": t,
            "total_threads": np_ * t, "invocations": len(invs),
            "warmup_s": st.mean(warm),
            "mean_s": st.mean(measured), "std_s": st.stdev(measured) if len(measured) > 1 else 0.0,
            "min_s": min(measured), "max_s": max(measured), "median_s": st.median(measured),
            "cv_pct": 100 * (st.stdev(measured) / st.mean(measured)) if len(measured) > 1 else 0.0,
            "runs": len(measured),
            "wall_s": st.mean(max(w) for _, w, _ in invs if w) if loads else float("nan"),
            "load_s": st.mean(loads) if loads else float("nan"),
            "load_std_s": st.stdev(loads) if len(loads) > 1 else 0.0,
            "peak_rss_mib": max(sum(r) for _, _, r in invs) / 1024 if invs[0][2] else float("nan"),
            "all_runs": " | ".join(" ".join(f"{x:.4f}" for x in e) for e, _, _ in invs),
        })
    # speedup & efficiency relative to 1 thread (thread experiment) / 1 process (mpi)
    for r in rows:
        base = [b for b in rows if b["experiment"] == r["experiment"] and b["algorithm"] == r["algorithm"]
                and (b["threads_per_proc"] == 1 if r["experiment"] == "threads" else b["processes"] == 1)]
        if base:
            r["speedup"] = base[0]["mean_s"] / r["mean_s"]
            scale = r["threads_per_proc"] if r["experiment"] == "threads" else r["processes"]
            r["efficiency_pct"] = 100 * r["speedup"] / scale
        else:
            r["speedup"] = r["efficiency_pct"] = float("nan")
    return rows


def parse_reference():
    p = LOGS / "reference.log"
    if not p.exists():
        return {}
    ref = {}
    for line in p.read_text().splitlines():
        for k, v in re.findall(r"(\w+(?:\[\d+\])?)=([\d.eE+-]+)", line):
            ref[k] = v
    return ref


def write_tables(rows, ref):
    keys = ["experiment", "algorithm", "processes", "threads_per_proc", "total_threads", "invocations", "warmup_s",
            "mean_s", "std_s", "median_s", "min_s", "max_s", "cv_pct", "runs", "speedup",
            "efficiency_pct", "wall_s", "load_s", "load_std_s", "peak_rss_mib", "all_runs"]
    with open(RES / "summary.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        for r in rows:
            w.writerow({k: (round(r[k], 4) if isinstance(r[k], float) else r[k]) for k in keys})

    md = ["# GeminiGraph on enwiki-2013: benchmark summary", ""]
    md += ["Times in seconds: mean ± std over all measured runs (each invocation runs 6 times; its first, warm-up run is excluded). The Runs column gives the number of measured runs pooled per configuration (5 per invocation).", ""]
    md += ["## Thread scaling (1 MPI process)", "",
           "| Algorithm | Threads | Runs | Mean (s) | Std (s) | CV % | Speedup | Efficiency % | Load (s) | Peak RSS (MiB) |",
           "|---|---|---|---|---|---|---|---|---|---|"]
    for a in ALGOS:
        for r in sorted([r for r in rows if r["experiment"] == "threads" and r["algorithm"] == a],
                        key=lambda r: r["threads_per_proc"]):
            md.append(f"| {NAMES[a]} | {r['threads_per_proc']} | {r['runs']} | {r['mean_s']:.4f} | {r['std_s']:.4f} | "
                      f"{r['cv_pct']:.1f} | {r['speedup']:.2f} | {r['efficiency_pct']:.0f} | "
                      f"{r['load_s']:.1f} | {r['peak_rss_mib']:.0f} |")
    md += ["", "## MPI process scaling (single machine, 16 threads total)", "",
           "| Algorithm | Processes × threads | Mean (s) | Std (s) | Speedup vs 1 proc | Load (s) | Total RSS (MiB) |",
           "|---|---|---|---|---|---|---|"]
    for a in ALGOS:
        for r in sorted([r for r in rows if r["experiment"] == "mpi" and r["algorithm"] == a],
                        key=lambda r: r["processes"]):
            md.append(f"| {NAMES[a]} | {r['processes']} × {r['threads_per_proc']} | {r['mean_s']:.4f} | "
                      f"{r['std_s']:.4f} | {r['speedup']:.2f} | {r['load_s']:.1f} | {r['peak_rss_mib']:.0f} |")
    if ref:
        md += ["", "## Serial reference (independent single-thread implementation)", "",
               "| Algorithm | Serial reference time (s) | Gemini best mean (s) | Gemini speedup over serial |",
               "|---|---|---|---|"]
        reft = {"bfs": "ref_bfs_time", "sssp": "ref_bfs_time", "cc": "ref_cc_time",
                "pagerank": "ref_pr_time", "bc": "ref_bc_time"}
        for a in ALGOS:
            g = [r["mean_s"] for r in rows if r["algorithm"] == a]
            if g and reft[a] in ref:
                s = float(ref[reft[a]])
                md.append(f"| {NAMES[a]} | {s:.3f} | {min(g):.4f} | {s / min(g):.2f}× |")
        md += ["", "Note: the serial SSSP reference is a BFS (all weights are 1.0)."]
        md += ["", "## Correctness validation (Gemini vs serial reference)", "",
               "| Algorithm | Metric | Gemini | Reference | Match |", "|---|---|---|---|---|"]

        def gem(algo, pattern):
            logs = sorted(LOGS.glob(f"threads_{algo}_np1_t*.log"))
            if not logs:
                return None
            m = re.search(pattern, logs[-1].read_text(errors="replace"))
            return m.groups() if m else None

        checks = [
            ("BFS", "vertices reached", gem("bfs", r"found_vertices = (\d+)"), (ref.get("ref_bfs_found"),)),
            ("CC", "weakly connected components", gem("cc", r"components = (\d+)"),
             (re.sub(r"\D", "", ref.get("ref_wcc_components", "")),)),
            ("SSSP", "farthest vertex, distance", gem("sssp", r"distance\[(\d+)\]=([\d.]+)"),
             next(((k[k.index('[') + 1:-1], v) for k, v in ref.items() if k.startswith("ref_sssp_max_distance")), None)),
            ("PageRank", "rank sum", gem("pagerank", r"pr_sum=([\d.]+)"), (ref.get("ref_pr_sum"),)),
            ("PageRank", "top vertex, rank", gem("pagerank", r"pr\[(\d+)\]=([\d.]+)"),
             next(((k[k.index('[') + 1:-1], v) for k, v in ref.items() if k.startswith("ref_pr_max")), None)),
            ("BC", "sum of dependencies", gem("bc", r"bc_dep_sum=([\d.]+)"), (ref.get("ref_bc_dep_sum"),)),
            ("BC", "max dependency vertex, value", gem("bc", r"bc_max\[(\d+)\]=([\d.]+)"),
             next(((k[k.index('[') + 1:-1], v) for k, v in ref.items() if k.startswith("ref_bc_max")), None)),
        ]
        for name, metric, g, r_ in checks:
            if not g or not r_ or None in r_:
                continue
            ok = all(abs(float(a) - float(b)) <= 1e-6 * max(1.0, abs(float(b))) for a, b in zip(g, r_))
            md.append(f"| {name} | {metric} | {', '.join(g)} | {', '.join(r_)} | {'yes' if ok else 'NO'} |")
    (RES / "summary.md").write_text("\n".join(md) + "\n")
    print((RES / "summary.md").read_text())


# ---------------------------------------------------------------- figures
def style(ax, title, xlabel, ylabel):
    ax.set_title(title, loc="left", fontsize=12, color=TEXT, pad=10)
    ax.set_xlabel(xlabel, color=TEXT2)
    ax.set_ylabel(ylabel, color=TEXT2)
    ax.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color("#bbbbbb")
    ax.tick_params(colors=TEXT2)


def direct_label(ax, x, y, algo, dy=0):
    ax.annotate(NAMES[algo], (x, y), xytext=(6, dy), textcoords="offset points",
                color=TEXT, fontsize=9, va="center")


def figures(rows):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    FIG.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({"font.size": 10, "figure.dpi": 150, "savefig.bbox": "tight"})

    thr = [r for r in rows if r["experiment"] == "threads"]
    tvals = sorted({r["threads_per_proc"] for r in thr})

    def series(exp, algo, key):
        rs = sorted([r for r in rows if r["experiment"] == exp and r["algorithm"] == algo],
                    key=lambda r: r[key])
        return rs

    # 1. execution time vs threads
    fig, ax = plt.subplots(figsize=(7.5, 4.5))
    for a in ALGOS:
        rs = series("threads", a, "threads_per_proc")
        if not rs:
            continue
        x = [r["threads_per_proc"] for r in rs]
        ax.errorbar(x, [r["mean_s"] for r in rs], yerr=[r["std_s"] for r in rs], color=COLORS[a],
                    lw=2, marker="o", ms=6, capsize=3, label=NAMES[a])
    ax.set_xscale("log", base=2)
    ax.set_yscale("log")
    ax.set_xticks(tvals, [str(t) for t in tvals])
    style(ax, "Execution time vs OpenMP threads (1 MPI process, enwiki-2013)", "Threads", "Time per run (s, log scale)")
    ax.legend(frameon=False, loc="upper right")
    fig.savefig(FIG / "01_time_vs_threads.png"); plt.close(fig)

    # 2. speedup vs threads
    fig, ax = plt.subplots(figsize=(7.5, 4.5))
    ax.plot(tvals, tvals, ls="--", color="#999999", lw=1.2, label="Ideal (linear)")
    for a in ALGOS:
        rs = series("threads", a, "threads_per_proc")
        if not rs:
            continue
        x = [r["threads_per_proc"] for r in rs]
        ax.plot(x, [r["speedup"] for r in rs], color=COLORS[a], lw=2, marker="o", ms=6, label=NAMES[a])
        direct_label(ax, x[-1], rs[-1]["speedup"], a)
    ax.axvline(8, color="#bbbbbb", lw=1, ls=":")
    ax.text(8, ax.get_ylim()[1] * 0.97, " 8 physical cores ", color=TEXT2, fontsize=8, ha="right", va="top")
    ax.set_xticks(tvals, [str(t) for t in tvals])
    style(ax, "Speedup over 1 thread", "Threads", "Speedup (×)")
    ax.legend(frameon=False, loc="upper left")
    fig.savefig(FIG / "02_speedup_vs_threads.png"); plt.close(fig)

    # 3. parallel efficiency
    fig, ax = plt.subplots(figsize=(7.5, 4.5))
    for a in ALGOS:
        rs = series("threads", a, "threads_per_proc")
        if not rs:
            continue
        x = [r["threads_per_proc"] for r in rs]
        ax.plot(x, [r["efficiency_pct"] for r in rs], color=COLORS[a], lw=2, marker="o", ms=6, label=NAMES[a])
    ax.set_xscale("log", base=2)
    ax.set_xticks(tvals, [str(t) for t in tvals])
    ax.set_ylim(0, 110)
    style(ax, "Parallel efficiency (speedup ÷ threads)", "Threads", "Efficiency (%)")
    ax.legend(frameon=False, loc="lower left")
    fig.savefig(FIG / "03_efficiency_vs_threads.png"); plt.close(fig)

    # 4. MPI process scaling
    mpi = [r for r in rows if r["experiment"] == "mpi"]
    if mpi:
        pvals = sorted({r["processes"] for r in mpi})
        fig, ax = plt.subplots(figsize=(7.5, 4.5))
        for a in ALGOS:
            rs = series("mpi", a, "processes")
            if not rs:
                continue
            x = [r["processes"] for r in rs]
            ax.errorbar(x, [r["mean_s"] for r in rs], yerr=[r["std_s"] for r in rs], color=COLORS[a],
                        lw=2, marker="o", ms=6, capsize=3, label=NAMES[a])
        ax.set_xticks(pvals, [f"{p} × {16 // p}" for p in pvals])
        ax.set_ylim(bottom=0)
        style(ax, "MPI processes on one machine (16 threads in total)", "MPI processes × threads each", "Time per run (s)")
        ax.legend(frameon=False, loc="upper left")
        fig.savefig(FIG / "04_mpi_process_scaling.png"); plt.close(fig)

    # 5. best configuration: compute time vs load time (two panels, no dual axis)
    best = {}
    for a in ALGOS:
        rs = [r for r in thr if r["algorithm"] == a]
        if rs:
            best[a] = min(rs, key=lambda r: abs(r["threads_per_proc"] - 8))
    if best:
        fig, axes = plt.subplots(1, 3, figsize=(12, 4))
        labels = [NAMES[a] for a in best]
        cols = [COLORS[a] for a in best]
        for ax, key, title, unit in [
            (axes[0], "mean_s", "Algorithm time per run", "s"),
            (axes[1], "load_s", "Graph loading + preprocessing", "s"),
            (axes[2], "peak_rss_mib", "Peak memory (RSS)", "MiB")]:
            vals = [best[a][key] for a in best]
            bars = ax.bar(labels, vals, color=cols, width=0.6, edgecolor="white", linewidth=2)
            for b, v in zip(bars, vals):
                ax.annotate(f"{v:.2f}" if unit == "s" else f"{v:.0f}", (b.get_x() + b.get_width() / 2, v),
                            xytext=(0, 3), textcoords="offset points", ha="center", fontsize=8, color=TEXT)
            style(ax, title, "", unit)
            ax.grid(axis="x", visible=False)
            ax.tick_params(axis="x", rotation=20)
        fig.suptitle("Per-algorithm cost at 8 threads (= physical cores), 1 MPI process", x=0.01, ha="left", color=TEXT)
        fig.tight_layout()
        fig.savefig(FIG / "05_time_load_memory.png"); plt.close(fig)

    # 6. run-to-run variability at 8 vs 16 threads (every run, warm-ups hollow)
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.5), sharey=True)
    for ax, tsel in zip(axes, (8, 16)):
        for i, a in enumerate(ALGOS):
            rs = [r for r in thr if r["algorithm"] == a and r["threads_per_proc"] == tsel]
            if not rs:
                continue
            for inv in rs[0]["all_runs"].split("|"):
                runs = [float(x) for x in inv.split()]
                jitter = [i + 0.12 * ((k % 5) - 2) / 2 for k in range(len(runs) - 1)]
                ax.scatter(jitter, runs[1:], color=COLORS[a], s=36, zorder=3, edgecolor="white", linewidth=1)
                ax.scatter([i], [runs[0]], facecolor="white", edgecolor=COLORS[a], s=46, linewidth=2, zorder=3)
        ax.set_xticks(range(len(ALGOS)), [NAMES[a] for a in ALGOS])
        style(ax, f"{tsel} threads", "", "Time per run (s)")
        ax.grid(axis="x", visible=False)
    axes[0].set_ylim(bottom=0)
    axes[0].scatter([], [], facecolor="white", edgecolor="#666666", s=46, linewidth=2, label="Warm-up run")
    axes[0].scatter([], [], color="#666666", s=36, label="Measured runs")
    axes[0].legend(frameon=False, loc="upper left")
    fig.suptitle("Run-to-run variation: physical cores (8) vs all hyperthreads (16)", x=0.01, ha="left", color=TEXT)
    fig.tight_layout()
    fig.savefig(FIG / "06_run_variability.png"); plt.close(fig)

    # 7. BFS frontier size per level & 8. PageRank deltas (from the max-thread logs)
    log = LOGS / f"threads_bfs_np1_t{max(tvals)}.log"
    if log.exists():
        text = log.read_text(errors="replace")
        first = text.split("exec_time")[0]
        act = [(int(i), int(n)) for i, n in re.findall(r"active\((\d+)\)>=(\d+)", first)]
        if act:
            fig, ax = plt.subplots(figsize=(7.5, 4.5))
            ax.bar([i for i, _ in act], [n for _, n in act], color=COLORS["bfs"], width=0.8)
            ax.set_yscale("log")
            pk = max(act, key=lambda t: t[1])
            ax.annotate(f"peak: {pk[1]:,} vertices at level {pk[0]}", pk, xytext=(10, 0),
                        textcoords="offset points", fontsize=9, color=TEXT)
            style(ax, "BFS frontier size per level (root = vertex 0)", "BFS level (iteration)", "Active vertices (log scale)")
            ax.grid(axis="x", visible=False)
            fig.savefig(FIG / "07_bfs_frontier.png"); plt.close(fig)
    log = LOGS / f"threads_pagerank_np1_t{max(tvals)}.log"
    if log.exists():
        text = log.read_text(errors="replace").split("exec_time")[0]
        d = [(int(i), float(v)) for i, v in re.findall(r"delta\((\d+)\)=([\d.]+)", text)]
        if d:
            fig, ax = plt.subplots(figsize=(7.5, 4.5))
            ax.plot([i for i, _ in d], [v for _, v in d], color=COLORS["pagerank"], lw=2, marker="o", ms=6)
            ax.set_yscale("log")
            style(ax, "PageRank: mean absolute change per iteration", "Iteration", "Delta (log scale)")
            fig.savefig(FIG / "08_pagerank_convergence.png"); plt.close(fig)

    # 9. degree distribution
    deg = RES / "degree_hist.csv"
    if deg.exists():
        data = {"out": [], "in": []}
        with open(deg) as f:
            for r in csv.DictReader(f):
                if int(r["degree"]) > 0:
                    data[r["kind"]].append((int(r["degree"]), int(r["count"])))
        fig, ax = plt.subplots(figsize=(7.5, 4.5))
        for kind, col, lab in [("out", "#257de0", "Out-degree"), ("in", "#f47230", "In-degree")]:
            ax.scatter([d for d, _ in data[kind]], [c for _, c in data[kind]], s=8, color=col, label=lab, alpha=0.8)
        ax.set_xscale("log"); ax.set_yscale("log")
        style(ax, "Degree distribution of enwiki-2013", "Degree (log)", "Number of vertices (log)")
        ax.legend(frameon=False, loc="upper right")
        fig.savefig(FIG / "09_degree_distribution.png"); plt.close(fig)

    print(f"figures written to {FIG}")


# ---------------------------------------------------------------- follow-up experiments
def kv(text):
    return dict(re.findall(r"(\w+(?:\[\d+\])?)=([\d.eE+-]+)", text))


def followups(rows):
    md = []
    data = {}

    # core probe
    probe = RES / "core_probe.csv"
    if probe.exists():
        per = {}
        with open(probe) as f:
            for r in csv.DictReader(f):
                per.setdefault(int(r["cpu"]), []).append(float(r["seconds"]))
        allv = [x for v in per.values() for x in v]
        within = st.mean(st.stdev(v) for v in per.values() if len(v) > 1)
        between = st.stdev([st.mean(v) for v in per.values()])
        md += ["", "## Core probe (fixed integer loop pinned to each logical CPU, 3 rounds)", "",
               f"Range {min(allv):.3f}-{max(allv):.3f} s. Mean spread *within* a CPU across rounds: {within:.3f} s; "
               f"spread *between* CPU means: {between:.3f} s. A between-CPU spread no larger than the within-CPU noise "
               "means no logical CPU is consistently slower, i.e. WSL2 vCPUs are not tied to P- or E-cores.", "",
               "| CPU | " + " | ".join(str(c) for c in sorted(per)) + " |",
               "|---|" + "---|" * len(per),
               "| mean (s) | " + " | ".join(f"{st.mean(per[c]):.3f}" for c in sorted(per)) + " |"]
        data["probe"] = per

    # pinned single-thread runs
    pinned = sorted(LOGS.glob("pinned_*_cpu*.log"))
    if pinned:
        unp = {r["algorithm"]: r for r in rows if r["experiment"] == "threads" and r["threads_per_proc"] == 1}
        md += ["", "## 1-thread runs pinned to a single logical CPU", "",
               "| Algorithm | Pinned CPU | Mean (s) | Std (s) | Unpinned 1-thread mean (s) |", "|---|---|---|---|---|"]
        for p in pinned:
            m = re.match(r"pinned_(\w+?)_cpu(\d+)\.log", p.name)
            ex = [float(x) for x in re.findall(r"exec_time=([\d.]+)", p.read_text(errors="replace"))][1:]
            if len(ex) > 1:
                u = unp.get(m.group(1))
                md.append(f"| {NAMES[m.group(1)]} | {m.group(2)} | {st.mean(ex):.4f} | {st.stdev(ex):.4f} | "
                          f"{u['mean_s']:.4f} |" if u else "")

    # multiple roots
    rootfile = RES / "roots.txt"
    if rootfile.exists():
        roots = rootfile.read_text().split()
        md += ["", "## BFS / SSSP / BC from several roots (8 threads, 5 measured runs each)", "",
               "Roots: vertex 0 plus 4 random vertices with out-degree > 0 (seed 42).", "",
               "| Root | Reached | BFS levels | BFS (s) | SSSP (s) | BC (s) | Results match reference |",
               "|---|---|---|---|---|---|---|"]
        mr = []
        for r in roots:
            ref = kv((LOGS / f"reference_root{r}.log").read_text()) if (LOGS / f"reference_root{r}.log").exists() else {}
            row = {"root": r, "reached": int(ref.get("ref_bfs_found", 0)), "levels": ref.get("ref_bfs_levels", "?")}
            ok = []
            for a in ("bfs", "sssp", "bc"):
                p = LOGS / f"roots_{a}_root{r}.log"
                if not p.exists():
                    continue
                text = p.read_text(errors="replace")
                ex = [float(x) for x in re.findall(r"exec_time=([\d.]+)", text)][1:]
                row[a] = (st.mean(ex), st.stdev(ex)) if len(ex) > 1 else (float("nan"), 0)
                g = kv(text)
                if a == "bfs":
                    m = re.search(r"found_vertices = (\d+)", text)
                    ok.append(m and m.group(1) == ref.get("ref_bfs_found"))
                elif a == "sssp":
                    gd = next(((k, float(v)) for k, v in g.items() if k.startswith("distance[")), None)
                    rd = next(((k.replace("ref_sssp_max_distance", "distance"), float(v))
                               for k, v in ref.items() if k.startswith("ref_sssp_max_distance")), None)
                    ok.append(gd == rd)
                else:
                    ok.append(abs(float(g.get("bc_dep_sum", "nan")) - float(ref.get("ref_bc_dep_sum", "nan")))
                              <= 1e-6 * max(1.0, float(ref.get("ref_bc_dep_sum", 1))))
            mr.append(row)
            cell = lambda a: f"{row[a][0]:.4f} ± {row[a][1]:.4f}" if a in row else "-"
            md.append(f"| {r} | {row['reached']:,} ({100 * row['reached'] / 4206785:.1f}%) | {row['levels']} | "
                      f"{cell('bfs')} | {cell('sssp')} | {cell('bc')} | {'yes' if ok and all(ok) else 'NO'} |")
        data["roots"] = mr

    if md:
        with open(RES / "summary.md", "a") as f:
            f.write("\n".join(md) + "\n")
        print("\n".join(md))
    return data


def followup_figures(data):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    if "probe" in data:
        per = data["probe"]
        cpus = sorted(per)
        fig, ax = plt.subplots(figsize=(7.5, 4.2))
        ax.bar(cpus, [st.mean(per[c]) for c in cpus], color="#257de0", width=0.7, alpha=0.35, label="Mean of 3 rounds")
        for c in cpus:
            ax.scatter([c] * len(per[c]), per[c], color="#257de0", s=22, zorder=3, edgecolor="white", linewidth=1)
        ax.scatter([], [], color="#257de0", s=22, label="Individual rounds")
        ax.set_xticks(cpus)
        ax.set_ylim(bottom=0)
        style(ax, "Single-thread speed of each WSL2 logical CPU", "Logical CPU (taskset -c)", "Time for fixed loop (s)")
        ax.grid(axis="x", visible=False)
        ax.legend(frameon=False, loc="lower right")
        fig.savefig(FIG / "10_core_probe.png"); plt.close(fig)
    if "roots" in data:
        mr = data["roots"]
        fig, ax = plt.subplots(figsize=(8.5, 4.5))
        w = 0.26
        for k, a in enumerate(("bfs", "sssp", "bc")):
            xs = [i + (k - 1) * w for i in range(len(mr))]
            ys = [row[a][0] if a in row else 0 for row in mr]
            es = [row[a][1] if a in row else 0 for row in mr]
            ax.bar(xs, ys, w * 0.9, yerr=es, capsize=2, color=COLORS[a], label=NAMES[a],
                   edgecolor="white", linewidth=1, error_kw={"ecolor": "#666666", "lw": 1})
        ax.set_xticks(range(len(mr)), [f"root {row['root']}\n{row['levels']} levels" for row in mr], fontsize=9)
        reach = sorted({f"{100 * row['reached'] / 4206785:.1f}%" for row in mr})
        style(ax, f"Traversal time from 5 roots (8 threads); every root reaches {', '.join(reach)} of vertices",
              "", "Time per run (s)")
        ax.title.set_fontsize(11)
        ax.grid(axis="x", visible=False)
        ax.set_ylim(0, max(row[a][0] + row[a][1] for row in mr for a in ("bfs", "sssp", "bc") if a in row) * 1.25)
        ax.legend(frameon=False, loc="upper left", ncol=3)
        fig.savefig(FIG / "11_multiple_roots.png"); plt.close(fig)


if __name__ == "__main__":
    rows = summarize()
    write_tables(rows, parse_reference())
    extra = followups(rows)
    try:
        figures(rows)
        followup_figures(extra)
    except ImportError:
        print("matplotlib not installed: CSV/markdown written, figures skipped")
