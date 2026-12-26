"""Export instance + Python reference results for the browser app (apps/chain)."""
from __future__ import annotations
import json, sys
import numpy as np
from . import synth, quality_tables as Q, optimize as O
from . import augmecon as AUG, stochastic as ST
from .model import Model, build_instance, METRICS


def fkey(f):
    return f"n|{f.site[0]}|{f.site[1]}|{f.cls}" if f.kind == "new" else (f"v|{f.county}" if f.kind == "conv" else None)


def metrics_for(over, keys):
    I = build_instance(7, **over); M = Model(I)
    kmap = {fkey(f): f.fid for f in I.facs if fkey(f)}
    op = {kmap[k] for k in keys if k in kmap}
    r = M.solve(open_set=op, integer=False)
    return {**r["metrics"], "stored_t": r["stored_t"], "unstored_t": r["unstored_t"]}


def main(out):
    seed = 7
    I = build_instance(seed); M = Model(I)
    S9, S10 = synth.SLIDES["s9"], synth.SLIDES["s10"]; k9, k10 = synth.SLIDES["s9_keys"], synth.SLIDES["s10_keys"]
    counties = []
    for i, c in enumerate(synth.COUNTIES):
        r9, r10 = dict(zip(k9, S9[c])), dict(zip(k10, S10[c]))
        counties.append({"n": c, "lat": synth.GEO[c][0], "lon": synth.GEO[c][1], "zone": synth.GEO[c][2], "supply": float(I.supply[i]),
                         "conc": r9["conc_t"], "metal": r9["metal_t"], "semi": r9["semi_t"], "uc": r10["uc_t"], "cv": r10["cv_t"],
                         "slide_new": r10["new_t"]})
    sites = [{"c": c, "k": k, "lat": la, "lon": lo, "on": True} for (c, k), (la, lo) in synth.site_coords(seed).items()]
    dests = [{"n": d[0], "anchor": d[1], "lat": synth.GEO[d[1]][0], "lon": synth.GEO[d[1]][1], "share": d[2]} for d in synth.DESTS]
    classes = [{"typ": t, "cap": c, "sf": f} for t, c, f in synth.NEW_CLASSES]
    p = dict(synth.BASE_PARAMS)
    data = {"counties": counties, "sites": sites, "dests": dests, "classes": classes, "p": p,
            "climate": {z: list(v) for z, v in Q.CLIMATE.items()}, "types": Q.TYPE_ASSUMP,
            "q": {"FMa": Q.FM_A, "FMb": Q.FM_B, "FMc": Q.FM_C, "Tload": Q.T_LOAD, "Imean": Q.I_MEAN, "Iamp": Q.I_AMP, "ho": Q.H_O,
                  "coupling": Q.COUPLING, "DML": Q.DML_LIMIT, "INS": Q.INSECT_MONTH, "a": Q.SHEDD_A, "b": Q.SHEDD_B,
                  "qs": Q.Q_SPEC, "pack": Q.PACK, "eff": Q.FAN_EFF, "rho": Q.RHO}}
    front = O.eps_front(M, n_loss=7, n_energy=4, time_limit=25)
    aug, aug_stats = AUG.augmecon2(M, grid=(8, 8, 4))
    ga = O.NSGA2(M, pop=40, gens=40, seed=1); gs, _ = ga.run()
    cands = [("ε/" + n, r) for n, r in front] + [("AUGMECON", r) for _, r in aug] + [("NSGA-II", r) for _, r in gs]
    F = np.array([[r["metrics"][m] for m in METRICS] for _, r in cands]); nd = O.nondominated(F)
    refs = []
    for (n, r), k in zip(cands, nd):
        if k:
            refs.append({"label": n, "keys": sorted(fkey(I.facs[f]) for f in r["opened"] if fkey(I.facs[f])), "py": {**r["metrics"], "stored_t": r["stored_t"], "unstored_t": r["unstored_t"]}})
    seen, uniq, n, na = set(), [], 0, 0
    for r in refs:
        k = tuple(r["keys"])
        if k in seen:
            continue
        seen.add(k)
        if r["label"] == "NSGA-II":
            n += 1; r["label"] = f"NSGA-II مرجع {n}"
        elif r["label"] == "AUGMECON":
            na += 1; r["label"] = f"AUGMECON {na}"
        uniq.append(r)
    refs = uniq
    # self-test references
    mc = min(refs, key=lambda x: x["py"]["cost"])["keys"]; ml = min(refs, key=lambda x: x["py"]["loss"])["keys"]
    tests = []
    for over in ({}, {"supply_factor": 0.8, "capex_factor": 1.3, "transport_per_tkm": 0.007, "interest": 0.25}):
        for nm, keys in (("empty", []), ("min-cost", mc), ("min-loss", ml)):
            tests.append({"over": over, "name": nm, "keys": keys, "py": metrics_for(over, keys)})
    from .scenarios import SCENARIOS
    scen = []
    for name, over in SCENARIOS:
        Is = build_instance(seed, **over); Ms = Model(Is); r = Ms.solve(time_limit=25, gap=3e-3)
        scen.append({"name": name, "over": over, "keys": sorted(fkey(Is.facs[f]) for f in r["opened"] if fkey(Is.facs[f])), "py": {**r["metrics"], "stored_t": r["stored_t"], "unstored_t": r["unstored_t"]}})
    # candidate plans for the decision under uncertainty (two-stage optima + scenario optima)
    plans = {(): "بدون سیلوی جدید"}
    for q in (0.0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0):
        r = ST.two_stage(ST.scenarios(p_done=q))
        plans.setdefault(tuple(r["keys"]), f"تصادفی (احتمال تکمیل {round(q * 100)}٪)")
    for sc in ST.scenarios():
        Is = build_instance(seed, **sc["over"]); r = Model(Is).solve(time_limit=25)
        k = tuple(sorted(fkey(Is.facs[f]) for f in r["opened"] if fkey(Is.facs[f])))
        plans.setdefault(k, f"بهینهٔ {sc['t'] / 1e6:.2f} م.تن" + ("" if sc["done"] else "، بدون تکمیل"))
    robust = {"purchases": [[t, p] for t, p in ST.PURCHASES], "p_done": ST.P_PIPELINE_DONE,
              "candidates": [{"label": v, "keys": list(k)} for k, v in plans.items()],
              "py": {"keys": ST.two_stage(ST.scenarios())["keys"], "expected_cost": ST.two_stage(ST.scenarios())["expected_cost"]}}
    json.dump({"robust": robust, "data": data, "refs": refs, "tests": tests, "scen": scen, "milp_mincost": min(r["py"]["cost"] for r in refs)}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print("refs", len(refs), "tests", len(tests))


if __name__ == "__main__":
    main(sys.argv[1])
