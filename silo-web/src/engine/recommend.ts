/**
 * توصیه به سرمایه‌گذار (چندهدفه): از میان طرح‌های موجود، طرح غیرمغلوب را با TOPSIS (وزن آنتروپی/برابر/دستی) برمی‌گزیند
 * و برای آن فهرست سیلوهای جدید/تبدیلی (شهرستان، رده) و مسیر محصول هر شهرستان (سیلو ← مقصد) را می‌سازد.
 * ماژول خالص (بدون React) تا هم در برنامه و هم در تست/پیش‌نمایش استفاده شود.
 */
import ENG from "./engine.ts";
import { fuzzyCompromise } from "./uncertainty.ts";
import type { PlanEval, makeModel } from "./service.ts";

type Model = ReturnType<typeof makeModel>;
export const OBJ_KEYS = ["cost", "energy", "loss", "co2"] as const;
export const Z_LABEL: Record<string, string> = { cost: "Z₁ هزینهٔ کل", energy: "Z₂ انرژی", loss: "Z₃ ضایعات", co2: "Z₄ انتشار CO₂" };
export const Z_UNIT: Record<string, string> = { cost: "میلیارد تومان/سال", energy: "kWh/سال", loss: "تن/سال", co2: "تن/سال" };

export type WeightMode = "entropy" | "equal" | "manual";
export interface RecoOpts {
  mode?: WeightMode;
  manual?: number[];          // وزن دستی Z₁..Z₄ (نرمال می‌شود)
  onlyPositiveNpv?: boolean;  // فقط طرح‌های با NPV مثبت
  excludeEmpty?: boolean;     // طرح «بدون سیلوی جدید» کاندید نباشد
}
export interface RankRow { index: number; label: string; closeness: number; nBuild: number; cost: number; energy: number; loss: number; co2: number; npv: number }
export interface Reco {
  index: number; plan: PlanEval; closeness: number; weights: number[]; mode: WeightMode;
  pool: number; candidates: number; front: number; ranking: RankRow[]; relaxed: boolean;
  noBuild: boolean;           // هیچ طرح احداثی NPV مثبت ندارد
  fuzzy: { index: number; label: string; score: number; agree: boolean };
}

const vec = (p: PlanEval) => OBJ_KEYS.map((k) => p.m[k]);

export function recommend(plans: PlanEval[], o: RecoOpts = {}): Reco | null {
  const mode = o.mode ?? "entropy";
  // حذف تکراری‌ها (کلید یکسان)
  const seen = new Set<string>(); const uniq: number[] = [];
  plans.forEach((p, i) => { const k = ENG.keyStr(new Set(p.keys)); if (!seen.has(k)) { seen.add(k); uniq.push(i); } });
  let relaxed = false;
  let cand = uniq.filter((i) => (o.excludeEmpty === false || plans[i].keys.length > 0) && (!o.onlyPositiveNpv || plans[i].npv > 0));
  if (!cand.length) { cand = uniq.filter((i) => plans[i].keys.length > 0); relaxed = true; }
  if (!cand.length) cand = uniq;
  if (!cand.length) return null;
  const F = cand.map((i) => vec(plans[i]));
  const nd = ENG.nondominated(F) as boolean[];
  const idx = cand.filter((_, a) => nd[a]);
  const X = idx.map((i) => vec(plans[i]));
  let w: number[];
  if (mode === "equal" || X.length < 2) w = [0.25, 0.25, 0.25, 0.25];
  else if (mode === "manual") {
    const m = (o.manual ?? [1, 1, 1, 1]).map((x) => Math.max(0, Number(x) || 0)), s = m.reduce((a, b) => a + b, 0);
    w = s > 0 ? m.map((x) => x / s) : [0.25, 0.25, 0.25, 0.25];
  } else w = ENG.entropyW(X);
  const c: number[] = X.length > 1 ? ENG.topsis(X, w) : [1];
  const order = idx.map((_, a) => a).sort((a, b) => c[b] - c[a]);
  const ranking: RankRow[] = order.map((a) => {
    const p = plans[idx[a]];
    return { index: idx[a], label: p.label, closeness: c[a], nBuild: p.keys.length, cost: p.m.cost, energy: p.m.energy, loss: p.m.loss, co2: p.m.co2, npv: p.npv };
  });
  // اگر هیچ طرح احداثی NPV مثبت نداشته باشد، «نساختن» توصیه می‌شود (وقتی شرط NPV مثبت فعال است)
  const builds = uniq.filter((i) => plans[i].keys.length > 0);
  const noBuild = builds.length > 0 && !builds.some((i) => plans[i].npv > 0);
  const empty = uniq.find((i) => plans[i].keys.length === 0);
  const stay = noBuild && !!o.onlyPositiveNpv && empty !== undefined;
  const best = stay ? empty! : idx[order[0]];
  const fz = fuzzyCompromise(X, w);
  const fi = fz.reduce((b, v, a) => (v > fz[b] ? a : b), 0);
  const fuzzy = { index: idx[fi], label: plans[idx[fi]].label, score: fz[fi], agree: idx[fi] === best };
  return { noBuild, index: best, plan: plans[best], closeness: c[order[0]], weights: w, mode, pool: uniq.length, candidates: cand.length, front: idx.length, ranking, relaxed, fuzzy };
}

/* ---------- جزئیات اجرایی طرح ---------- */
export interface BuildRow {
  key: string; county: string; action: "جدید" | "تبدیلی"; material: string; tier: string; cap: number; capex: number; stored: number; util: number;
}
export interface RouteRow { county: string; silo: string; dest: string; tons: number; km: number; direct: boolean }
export interface CountyRow { county: string; supply: number; stored: number; direct: number; silos: string }

const MAT: Record<string, string> = { concrete: "بتنی", metal: "فلزی", semi: "نیمه‌مکانیزه", conv: "بتنی (تبدیلی)" };
export function facLabel(I: any, fid: number): string {
  const f = I.facs[fid], cn = I.C[f.ci].n;
  if (f.kind === "existing") return `سیلوی موجود ${MAT[f.typ]} — ${cn}`;
  if (f.kind === "uc") return `سیلوی در حال ساخت — ${cn}`;
  if (f.kind === "conv") return `سیلوی تبدیلی — ${cn}`;
  return `سیلوی جدید ${MAT[f.typ]} ${(f.cap / 1000).toLocaleString("fa-IR")} هزار تنی — ${cn}`;
}
const turn = (I: any, typ: string) => I.p.turnover[typ === "conv" ? "concrete" : typ];

export function planDetails(model: Model, plan: PlanEval) {
  const I: any = model.I, e: any = plan.e;
  const builds: BuildRow[] = plan.keys.map((k): BuildRow => {
    const fid = I.byKey[k], f = I.facs[fid], stored = e.use[fid] || 0, thr = f.cap * turn(I, f.typ);
    const isNew = f.kind === "new";
    return {
      key: k, county: I.C[f.ci].n, action: isNew ? "جدید" : "تبدیلی", material: MAT[f.typ] ?? f.typ,
      tier: isNew ? `رده ${(f.cap / 1000).toLocaleString("fa-IR")} هزار تن` : `تبدیل ${(f.cap / 1000).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} هزار تن نیمه‌مکانیزه`,
      cap: f.cap, capex: f.capex, stored, util: thr > 0 ? stored / thr : 0,
    };
  }).sort((a, b) => a.county.localeCompare(b.county, "fa") || b.cap - a.cap);

  // تجزیهٔ مسیر: شهرستان → سیلو → مقصد (سهم هر مقصد از خروجی سیلو به‌نسبت)
  const outBy: Record<number, { k: number; v: number }[]> = {};
  e.W.forEach((w: any) => (outBy[w.f] ||= []).push({ k: w.k, v: w.v }));
  const acc = new Map<string, RouteRow>();
  const add = (county: string, silo: string, dest: string, tons: number, km: number, direct: boolean) => {
    const key = `${county}|${silo}|${dest}`, r = acc.get(key);
    if (r) { r.km = (r.km * r.tons + km * tons) / (r.tons + tons); r.tons += tons; } else acc.set(key, { county, silo, dest, tons, km, direct });
  };
  e.X.forEach((x: any) => {
    const outs = outBy[x.f] ?? [], tot = outs.reduce((s, o) => s + o.v, 0) || 1;
    outs.forEach((o) => add(I.C[x.i].n, facLabel(I, x.f), I.dests[o.k].n, (x.v * o.v) / tot, I.Dcf[x.i][x.f] + I.Dfk[x.f][o.k], false));
  });
  e.U.forEach((u: any) => add(I.C[u.i].n, "ارسال مستقیم (بدون ذخیره‌سازی)", I.dests[u.k].n, u.v, I.Dck[u.i][u.k], true));
  const routes = [...acc.values()].filter((r) => r.tons >= 0.5).sort((a, b) => a.county.localeCompare(b.county, "fa") || b.tons - a.tons);

  const counties: CountyRow[] = I.C.map((c: any, i: number) => {
    const xs = e.X.filter((x: any) => x.i === i), st = xs.reduce((s: number, x: any) => s + x.v, 0);
    const di = e.U.filter((u: any) => u.i === i).reduce((s: number, u: any) => s + u.v, 0);
    const names = [...new Set(xs.map((x: any) => facLabel(I, x.f).replace(/ — .*/, "") + " (" + I.C[I.facs[x.f].ci].n + ")"))];
    return { county: c.n, supply: I.supply[i], stored: st, direct: di, silos: names.join("، ") };
  });
  return { builds, routes, counties };
}

/** مقایسهٔ طرح توصیه‌شده با «بدون سیلوی جدید» و بهترین مقدار هر هدف در میان طرح‌های موجود */
export function objectiveGap(plans: PlanEval[], rec: PlanEval, base: PlanEval["m"]) {
  return OBJ_KEYS.map((k) => {
    const best = Math.min(...plans.map((p) => p.m[k])), v = rec.m[k];
    return { key: k, label: Z_LABEL[k], unit: Z_UNIT[k], value: v, base: base[k], best, vsBase: base[k] ? (v - base[k]) / base[k] : 0, vsBest: best ? (v - best) / best : 0 };
  });
}
