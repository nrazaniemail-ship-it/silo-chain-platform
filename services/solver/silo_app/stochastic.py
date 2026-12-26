"""Two-stage stochastic siting: build decisions are taken before the wheat volume and the completion of the
under-construction silos are known; flows adapt in each scenario. Exact deterministic-equivalent MILP.

Objective: expected annual cost (annualised capex + expected operating cost). With discount rate = interest and
horizon = asset life this is equivalent to maximising expected NPV. Scenario probabilities are assumptions.
"""
from __future__ import annotations

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import block_diag, coo_matrix, vstack

from .model import Model, build_instance

PURCHASES = ((1.42e6, 0.20), (1.50e6, 0.30), (1.60e6, 0.20), (1.75e6, 0.20), (1.80e6, 0.10))
P_PIPELINE_DONE = 0.6


def fkey(f):
    return f"n|{f.site[0]}|{f.site[1]}|{f.cls}" if f.kind == "new" else (f"v|{f.county}" if f.kind == "conv" else None)


def scenarios(purchases=PURCHASES, p_done=P_PIPELINE_DONE, base_total=None):
    base_total = base_total or build_instance(7).params["total_purchase_t"]
    base_sum = float(build_instance(7).supply.sum())
    out = []
    for t, p in purchases:
        for done, q in ((True, p_done), (False, 1 - p_done)):
            out.append({"t": t, "done": done, "p": p * q,
                        "over": {"supply_factor": t / base_sum, "pipeline_available": done}})
    return out


def two_stage(scen, time_limit=300.0, gap=2e-3, seed=7):
    probs, keymaps = [], []
    for s in scen:
        I = build_instance(seed, **s["over"]); M = Model(I)
        pr = M.solve(problem_only=True)
        probs.append(pr)
        keymaps.append({fkey(I.facs[f]): j for f, j in pr["y_index"].items()})
    off = np.cumsum([0] + [len(p["c"]) for p in probs])
    n = int(off[-1])
    A = block_diag([p["A"] for p in probs], format="csr")
    lo = np.concatenate([p["lo"] for p in probs]); hi = np.concatenate([p["hi"] for p in probs])
    rows, cols, vals, r = [], [], [], 0          # non-anticipativity: y_s = y_0
    for s in range(1, len(probs)):
        for key, j in keymaps[s].items():
            rows += [r, r]; cols += [int(off[s]) + j, keymaps[0][key]]; vals += [1.0, -1.0]; r += 1
    if r:
        A = vstack([A, coo_matrix((vals, (rows, cols)), shape=(r, n))]).tocsr()
        lo = np.concatenate([lo, np.zeros(r)]); hi = np.concatenate([hi, np.zeros(r)])
    c = np.concatenate([sc["p"] * p["c"] for sc, p in zip(scen, probs)])
    integrality = np.zeros(n)
    for key, j in keymaps[0].items():            # the other copies are fixed by the equalities
        integrality[j] = 1
    res = milp(c, constraints=LinearConstraint(A, lo, hi),
               bounds=Bounds(np.concatenate([p["lb"] for p in probs]), np.concatenate([p["ub"] for p in probs])),
               integrality=integrality, options={"time_limit": time_limit, "mip_rel_gap": gap, "disp": False})
    if res.x is None:
        return {"feasible": False, "status": res.message}
    return {"feasible": True, "keys": sorted(k for k, j in keymaps[0].items() if res.x[j] > 0.5),
            "expected_cost": float(res.fun), "gap": float(getattr(res, "mip_gap", 0.0) or 0.0), "status": res.message}
