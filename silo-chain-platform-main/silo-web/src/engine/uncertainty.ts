/** عدم‌قطعیت: شبیه‌سازی مونت‌کارلو (مکعب لاتین، توزیع مثلثی)، نقطهٔ سربه‌سر و انتخاب فازی. توابع خالص. */
// @ts-nocheck
import ENG from "./engine.ts";

/** [کلید، عنوان، کمینه، محتمل‌ترین، بیشینه] — بازه‌ها فرضی‌اند [ف] */
export const UNCERTAIN: [string, string, number, number, number][] = [
  ["unstored_penalty", "جریمهٔ ذخیره‌نشده (م.ت./تن)", 4, 11, 18],
  ["price_per_t", "قیمت گندم (م.ت./تن)", 35, 50.1, 60],
  ["capex_factor", "ضریب هزینهٔ احداث", 0.85, 1, 1.5],
  ["transport_per_tkm", "هزینهٔ حمل (م.ت./تن·km)", 0.0032, 0.0045, 0.0068],
  ["interest", "نرخ تنزیل واقعی", 0.10, 0.18, 0.28],
  ["supply_factor", "ضریب عرضه (خرید)", 0.7, 1, 1.25],
  ["loss_value_mult", "ضریب ارزش ضایعه", 1.5, 2.5, 3],
  ["open_loss_frac", "ضایعات فضای باز", 0.02, 0.04, 0.07],
  ["construction_years", "مدت ساخت (سال)", 1, 2, 4],
];
/** وارون تابع توزیع مثلثی */
export const triInv = (u: number, a: number, m: number, b: number) =>
  b <= a ? a : u < (m - a) / (b - a) ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m));

/** بازه‌ها حول مقدار فعلی کاربر جابه‌جا می‌شوند (نسبت کمینه و بیشینه به محتمل‌ترین ثابت می‌ماند) */
export function ranges(D: any, over: Record<string, number> = {}) {
  return UNCERTAIN.map(([k, label, lo, mode, hi]) => {
    const v = over[k] ?? D.p[k];
    return { key: k, label, lo: v * (lo / mode), mode: v, hi: v * (hi / mode) };
  });
}

export function evalNpv(D: any, keys: string[], over: Record<string, number>, years = 25) {
  const I = ENG.build(D, over);
  const open = new Set(keys.filter((k) => I.byKey[k] !== undefined));
  const e = ENG.evaluate(I, open), base = ENG.evaluate(I, new Set());
  const f = ENG.finance(I, e, base, { disc: I.p.interest, years });
  return { npv: f.npv, benefit: f.benefit, capex: e.capex };
}

const quantile = (s: number[], q: number) => {
  const h = (s.length - 1) * q, l = Math.floor(h);
  return s[l] + (h - l) * ((s[l + 1] ?? s[l]) - s[l]);
};

export async function monteCarlo(D: any, keys: string[], over: Record<string, number> = {}, n = 400, seed = 12345, onProgress?: (f: number) => unknown) {
  const R = ranges(D, over), r = ENG.rng(seed);
  for (let i = 0; i < 20; i++) r();
  const cols = R.map(() => {
    const c = Array.from({ length: n }, (_, i) => (i + r()) / n);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    return c;
  });
  const npv: number[] = [], X = R.map(() => [] as number[]);
  for (let i = 0; i < n; i++) {
    const o = { ...over };
    R.forEach((p, k) => {
      let v = triInv(cols[k][i], p.lo, p.mode, p.hi);
      if (p.key === "construction_years") v = Math.round(v);
      o[p.key] = v; X[k].push(v);
    });
    npv.push(evalNpv(D, keys, o).npv);
    if (onProgress && i % 25 === 0) await onProgress(i / n);
  }
  const s = [...npv].sort((a, b) => a - b), tail = s.slice(0, Math.max(1, Math.round(n * 0.05)));
  const importance = R.map((p, k) => ({ key: p.key, label: p.label, rho: ENG.spearman(X[k], npv), lo: p.lo, mode: p.mode, hi: p.hi }))
    .sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho));
  const mean = s.reduce((a, b) => a + b, 0) / n;
  return {
    n, mean, p5: quantile(s, 0.05), p50: quantile(s, 0.5), p95: quantile(s, 0.95), min: s[0], max: s[n - 1],
    pNeg: s.filter((v) => v < 0).length / n, cvar5: tail.reduce((a, b) => a + b, 0) / tail.length, importance, samples: s,
  };
}

/** مقدار پارامتر که NPV طرح را صفر می‌کند (دوبخشی)؛ null = در بازه تغییر علامت ندارد */
export function breakEven(D: any, keys: string[], over: Record<string, number>, key: string, lo: number, hi: number) {
  const f = (v: number) => evalNpv(D, keys, { ...over, [key]: v }).npv;
  let a = lo, b = hi, fa = f(a);
  if (fa * f(b) > 0) return null;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2, fm = f(m);
    if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
  }
  return (a + b) / 2;
}

/** رضایت فازی خطی و انتخاب طرح سازشی (روش دوم در کنار TOPSIS؛ Sun و همکاران، 2025) */
export function fuzzyCompromise(X: number[][], w?: number[]) {
  const m = X[0].length, wt = w ?? Array(m).fill(1 / m);
  const mn = wt.map((_, j) => Math.min(...X.map((r) => r[j]))), mx = wt.map((_, j) => Math.max(...X.map((r) => r[j])));
  return X.map((r) => r.reduce((s, v, j) => s + wt[j] * (mx[j] > mn[j] ? (mx[j] - v) / (mx[j] - mn[j]) : 1), 0));
}
