"""AUGMECON-II (Mavrotas & Florios, 2013) on the silo MILP; method as applied by Segredo et al. (EJOR, 2026).

min cost  s.t. loss <= e1, energy <= e2, co2 <= e3, with (i) a lexicographic payoff table,
(ii) an augmentation term that removes weakly efficient points, (iii) the bypass coefficient on the
innermost grid and (iv) early exit on infeasibility. The augmented term -delta*sum(slack_k/r_k) equals
+delta*sum(f_k/r_k) up to a constant, so no extra variables are needed.
"""
from __future__ import annotations

import itertools

import numpy as np

from .model import METRICS, Model

CONSTRAINED = ("loss", "energy", "co2")


def payoff(M: Model, time_limit: float, gap: float):
    rows = []
    for first in METRICS:
        r = M.solve(objective={first: 1.0}, time_limit=time_limit, gap=gap)
        eps = {first: r["metrics"][first] * (1 + 1e-6) + 1e-6}
        second = "cost" if first != "cost" else "loss"
        r2 = M.solve(objective={second: 1.0}, eps=eps, time_limit=time_limit, gap=gap)
        rows.append(r2 if r2["feasible"] else r)
    return rows


def augmecon2(M: Model, grid=(8, 4, 3), delta=1e-3, time_limit=30.0, gap=1e-4, log=None):
    """Return ([(label, result)], stats)."""
    pay = payoff(M, time_limit, gap)
    F = np.array([[r["metrics"][m] for m in METRICS] for r in pay])
    lo = {m: F[:, i].min() for i, m in enumerate(METRICS)}
    hi = {m: F[:, i].max() for i, m in enumerate(METRICS)}
    rng = {m: max(hi[m] - lo[m], 1e-9) for m in METRICS}
    levels = [np.linspace(hi[m], lo[m], g + 1) for m, g in zip(CONSTRAINED, grid)]  # loose -> tight
    step = rng[CONSTRAINED[0]] / grid[0]
    obj = {"cost": 1.0, **{m: delta * rng["cost"] / rng[m] for m in CONSTRAINED}}
    out = [(f"min-{m}", r) for m, r in zip(METRICS, pay)]
    stats = {"payoff": len(METRICS) * 2, "solves": 0, "bypassed": 0, "infeasible": 0, "points": int(np.prod([g + 1 for g in grid]))}
    for tail in itertools.product(*[range(len(x)) for x in levels[1:]]):
        i = 0
        while i < len(levels[0]):
            idx = (i, *tail)
            eps = {m: float(levels[k][j]) * (1 + 1e-9) for k, (m, j) in enumerate(zip(CONSTRAINED, idx))}
            r = M.solve(objective=obj, eps=eps, time_limit=time_limit, gap=gap)
            stats["solves"] += 1
            if not r["feasible"]:
                stats["infeasible"] += 1
                break
            out.append(("ε " + "-".join(map(str, idx)), r))
            slack = eps[CONSTRAINED[0]] - r["metrics"][CONSTRAINED[0]]
            b = max(0, int(slack / step))
            stats["bypassed"] += min(b, len(levels[0]) - i - 1)
            i += 1 + b
        if log:
            log(tail, stats)
    return out, stats
