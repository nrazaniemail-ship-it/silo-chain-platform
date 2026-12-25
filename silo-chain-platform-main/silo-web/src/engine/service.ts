import ENG from "./engine.ts";
import APP from "../data/app_data.json";

export const OBJ_LABEL: Record<string, string> = {
  cost: "هزینه کل (م.ت.)", energy: "انرژی (kWh)", loss: "ضایعات (t)", co2: "CO₂ (t)",
};
export const A: any = APP;
let countyRows: any[] | null = null;
/** ردیف‌های ویرایش‌شدهٔ شهرستان‌ها (از جدول «ورودی‌ها»)؛ null = داده‌های پیش‌فرض */
export function setCountyRows(rows: any[] | null) { countyRows = rows; }
export function baseData() {
  const D = ENG.clone(A.data);
  if (!countyRows) return D;
  const orig: Record<string, any> = Object.fromEntries(D.counties.map((c: any) => [c.n, c]));
  D.counties = countyRows.map((r) => {
    const o = orig[r.n] ?? {};
    return {
      cv: 0, slide_new: 0, dot: 0, ...o,
      n: r.n, zone: ["south", "plain", "mountain"].includes(r.zone) ? r.zone : (o.zone ?? "plain"), lat: Number(r.lat), lon: Number(r.lon),
      supply: Number(r.supply) || 0, conc: Number(r.conc) || 0, metal: Number(r.metal) || 0, semi: Number(r.semi) || 0, uc: Number(r.uc) || 0,
    };
  });
  const names = new Set(D.counties.map((c: any) => c.n));
  D.sites = D.sites.filter((s: any) => names.has(s.c));
  return D;
}

export interface PlanEval {
  label: string; keys: string[];
  m: { cost: number; energy: number; loss: number; co2: number };
  stored: number; unst: number; capex: number; npv: number; irr: number; payback: number; e: any;
}
export interface Fin { disc: number; years: number }
export const defaultFin = (): Fin => ({ disc: A.data.p.interest, years: 25 });

export function makeModel(D = baseData(), over?: Record<string, unknown>) {
  const I = ENG.build(D, over);
  const base = ENG.evaluate(I, new Set());
  return { I, base };
}
export function evalPlan(model: ReturnType<typeof makeModel>, keys: string[], label: string, fin: Fin = defaultFin()): PlanEval {
  const ks = keys.filter((k) => model.I.byKey[k] !== undefined);
  const e = ENG.evaluate(model.I, new Set(ks));
  const f = ENG.finance(model.I, e, model.base, fin);
  return { label, keys: ks, m: e.m, stored: e.stored, unst: e.unst, capex: e.capex, npv: f.npv, irr: f.irr, payback: f.payback, e };
}
export const refPlans = (model = makeModel(), fin = defaultFin()) =>
  (A.refs as { label: string; keys: string[] }[]).map((r) => evalPlan(model, r.keys, r.label, fin));

/** نمودار گردبادی: ±20٪ تغییر هر پارامتر روی هزینهٔ طرح مرجع (پارامترهای اسکالر) */
export function tornado(keys: string[], pct = 0.2, over: Record<string, number> = {}) {
  const names: [string, string][] = [
    ["capex_per_t", "هزینه ساخت/تن"], ["opex_per_t", "هزینه بهره‌برداری"], ["transport_per_tkm", "کرایه حمل"],
    ["energy_tariff", "تعرفه انرژی"], ["price_per_t", "قیمت گندم"], ["unstored_penalty", "جریمه ذخیره‌نشده"],
    ["supply_factor", "ضریب عرضه"], ["loss_value_mult", "ضریب ارزش ضایعات"],
  ];
  const D0 = baseData();
  const run = (name: string, f: number) => {
    const D = baseData();
    const v = (over[name] ?? (D.p as any)[name]);
    const nv = typeof v === "number" ? v * f : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (x as number) * f]));
    const model = makeModel(D, { ...over, [name]: nv });
    return evalPlan(model, keys, "s").m.cost;
  };
  const mid = evalPlan(makeModel(D0, over), keys, "b").m.cost;
  return {
    base: mid,
    rows: names.filter(([n]) => (D0.p as any)[n] !== undefined).map(([n, t]) => {
      const lo = run(n, 1 - pct), hi = run(n, 1 + pct);
      return { key: n, label: t, lo, hi, swing: Math.abs(hi - lo) };
    }).sort((a, b) => b.swing - a.swing),
  };
}

export const fmt = (x: number, d = 0) =>
  Number.isFinite(x) ? x.toLocaleString("fa-IR", { maximumFractionDigits: d }) : "—";
/** م.ت. → میلیارد تومان */
export const bn = (x: number) => x / 1000;
