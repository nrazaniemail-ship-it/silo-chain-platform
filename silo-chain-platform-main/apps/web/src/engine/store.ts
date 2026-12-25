import { A, evalPlan, makeModel, baseData, setCountyRows, type Fin, type PlanEval } from "./service.ts";
import { safeGet } from "../providers/auth-provider.ts";

type Model = ReturnType<typeof makeModel>;
export interface State { over: Record<string, number>; model: Model; plans: PlanEval[]; sel: number; fin: Fin }

const fin = (over: Record<string, number>): Fin => ({ disc: over.interest ?? A.data.p.interest, years: 25 });
const refs = () => A.refs as { label: string; keys: string[] }[];

function loadCounties() {
  const raw = safeGet("silo.db.counties");
  if (!raw) return setCountyRows(null);
  try { const rows = JSON.parse(raw); setCountyRows(Array.isArray(rows) && rows.length ? rows : null); } catch { setCountyRows(null); }
}
function build(over: Record<string, number>, prev?: PlanEval[], sel = 0): State {
  loadCounties();
  const model = makeModel(baseData(), over);
  const f = fin(over);
  const src = prev ? prev.map((p) => ({ label: p.label, keys: p.keys })) : refs();
  return { over, model, plans: src.map((r) => evalPlan(model, r.keys, r.label, f)), sel: Math.min(sel, src.length - 1), fin: f };
}

let state: State = build({});
const subs = new Set<() => void>();
const emit = (s: State) => { state = s; subs.forEach((f) => f()); };

export const getState = () => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };

/** مفروضات: مقدار عددی یک پارامتر p را تغییر می‌دهد (undefined = بازگشت به پیش‌فرض) و همهٔ طرح‌ها را دوباره ارزیابی می‌کند */
export function setOver(key: string, value: number | undefined) {
  const over = { ...state.over };
  if (value === undefined || value === A.data.p[key]) delete over[key]; else over[key] = value;
  emit(build(over, state.plans, state.sel));
}
export const resetOver = () => emit(build({}, state.plans, state.sel));
export const setSel = (i: number) => emit({ ...state, sel: i });
export function addPlans(list: PlanEval[]) { emit({ ...state, plans: [...state.plans, ...list] }); }
/** پس از ویرایش/حذف شهرستان‌ها: مدل و همهٔ طرح‌ها دوباره ساخته می‌شود (طرح‌هایی که سایتشان حذف شده خودکار کنار می‌روند) */
export const refreshCounties = () => emit(build(state.over, state.plans, state.sel));
export const _reset = () => emit(build({}));
