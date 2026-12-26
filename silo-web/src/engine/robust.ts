/**
 * تصمیم زیر عدم‌قطعیت: سیلوها پیش از معلوم‌شدن «حجم خرید» و «تکمیل ظرفیت در دست احداث» ساخته می‌شوند
 * و جریان گندم در هر سناریو تطبیق می‌یابد. طرح‌های نامزد (جواب دقیق مدل دومرحله‌ای تصادفی و بهینهٔ سناریوها
 * از حل‌کنندهٔ پایتون) در همهٔ سناریوها ارزیابی می‌شوند. احتمال‌ها فرضی‌اند [ف].
 */
// @ts-nocheck
import ENG from "./engine.ts";

export interface Candidate { label: string; keys: string[] }

/** احتمال‌ها نرمال می‌شوند؛ purchases = [[تن، احتمال], ...] */
export function robustScenarios(D: any, purchases: [number, number][], pDone: number) {
  const base = D.counties.reduce((a: number, c: any) => a + c.supply, 0);
  const tot = purchases.reduce((a, [, p]) => a + Math.max(0, p), 0) || 1;
  const q = Math.min(1, Math.max(0, pDone));
  return purchases.flatMap(([t, p]) => [true, false].map((done) => ({
    t, done, p: (Math.max(0, p) / tot) * (done ? q : 1 - q),
    over: { supply_factor: (t / base) * (D.p.supply_factor || 1), pipeline_available: done },
  })));
}

export function robustEval(D: any, candidates: Candidate[], over: Record<string, number>, purchases: [number, number][], pDone: number, years = 25) {
  const all = [{ label: "بدون سیلوی جدید", keys: [] as string[] }, ...candidates.filter((c) => c.keys.length)];
  const scen = robustScenarios(D, purchases, pDone);
  const rows = all.map((c) => ({ label: c.label, keys: c.keys, nBuild: c.keys.length, capex: 0, cost: 0, enpv: 0, worst: Infinity, regret: 0, pNeg: 0, npv: [] as number[] }));
  for (const s of scen) {
    const I = ENG.build(D, { ...over, ...s.over }), base = ENG.evaluate(I, new Set());
    const npv = rows.map((r) => {
      const e = ENG.evaluate(I, new Set(r.keys.filter((k) => I.byKey[k] !== undefined)));
      const v = r.keys.length ? ENG.finance(I, e, base, { disc: I.p.interest, years }).npv : 0;
      r.cost += s.p * e.m.cost; r.capex = e.capex; r.npv.push(v);
      return v;
    });
    if (s.p <= 0) continue;
    const best = Math.max(...npv);
    rows.forEach((r, i) => {
      r.enpv += s.p * npv[i];
      r.worst = Math.min(r.worst, npv[i]);
      r.regret = Math.max(r.regret, best - npv[i]);
      if (npv[i] < 0) r.pNeg += s.p;
    });
  }
  const pick = (f: (r: any) => number) => rows.reduce((b, r) => (f(r) < f(b) - 1e-9 ? r : b), rows[0]);
  return { scenarios: scen, rows, bestExpected: pick((r) => r.cost), minRegret: pick((r) => r.regret) };
}
