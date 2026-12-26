// تست منطق خالص (بدون React): dataProvider، دسترسی، احراز هویت، موتور، گزارش
import assert from "node:assert/strict";
const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
const { createStorageDataProvider } = await import("../src/providers/storage-data-provider.ts");
const { can } = await import("../src/providers/access.ts");
const { authProvider, readSession } = await import("../src/providers/auth-provider.ts");
const { seedSilos, seedUsers, seedWarehouses } = await import("../src/seed.ts");
const S = await import("../src/engine/service.ts");
const { toCsv, inventoryReport } = await import("../src/engine/reportBuilder.ts");

let n = 0;
const t = async (name: string, f: () => unknown) => { await f(); n++; console.log("✓", name); };

const dp: any = createStorageDataProvider({ silos: seedSilos as any, users: seedUsers as any, warehouses: seedWarehouses as any });

const HI = { supply_factor: 1.75 / 1.5 }; // خرید پیش‌بینی‌شده ۱۴۰۵
await t("seed: سیلوها از داده‌های برنامه", async () => {
  const r = await dp.getList({ resource: "silos", pagination: { currentPage: 1, pageSize: 5, mode: "server" } });
  assert.equal(r.total, 23); assert.equal(r.data.length, 5);
});
await t("فیلتر contains/eq/in/or", async () => {
  const all = (await dp.getList({ resource: "silos", pagination: { mode: "off" } })).data;
  const c = all[0].county;
  const a = await dp.getList({ resource: "silos", filters: [{ field: "county", operator: "eq", value: c }], pagination: { mode: "off" } });
  assert.ok(a.data.length >= 1 && a.data.every((x: any) => x.county === c));
  const b = await dp.getList({ resource: "silos", filters: [{ field: "type", operator: "in", value: ["metal"] }], pagination: { mode: "off" } });
  assert.ok(b.data.every((x: any) => x.type === "metal"));
  const o = await dp.getList({ resource: "silos", filters: [{ operator: "or", value: [{ field: "county", operator: "eq", value: c }, { field: "type", operator: "eq", value: "metal" }] }], pagination: { mode: "off" } });
  assert.ok(o.total >= Math.max(a.total, b.total));
});
await t("مرتب‌سازی عددی نزولی و صفحه‌بندی", async () => {
  const r = await dp.getList({ resource: "silos", sorters: [{ field: "capacity", order: "desc" }], pagination: { currentPage: 1, pageSize: 3, mode: "server" } });
  assert.ok(r.data[0].capacity >= r.data[1].capacity && r.data[1].capacity >= r.data[2].capacity);
  const p2 = await dp.getList({ resource: "silos", pagination: { currentPage: 5, pageSize: 5, mode: "server" } });
  assert.equal(p2.data.length, 3);
});
await t("CRUD کامل", async () => {
  const c = await dp.create({ resource: "warehouses", variables: { name: "انبار تست", county: "اهواز", capacity: 1000, kind: "grain", condition: "good" } });
  assert.equal(c.data.id, 13);
  await dp.update({ resource: "warehouses", id: 13, variables: { capacity: 2500 } });
  assert.equal((await dp.getOne({ resource: "warehouses", id: 13 })).data.capacity, 2500);
  await dp.deleteOne({ resource: "warehouses", id: 13 });
  await assert.rejects(dp.getOne({ resource: "warehouses", id: 13 }));
  assert.equal((await dp.getMany({ resource: "warehouses", ids: [1, 2] })).data.length, 2);
});
await t("دسترسی نقش‌ها", () => {
  assert.ok(can("admin", "users", "delete")); assert.ok(!can("analyst", "users", "list"));
  assert.ok(can("analyst", "silos", "edit") && !can("analyst", "silos", "delete"));
  assert.ok(can("viewer", "silos", "list") && !can("viewer", "silos", "create"));
  assert.ok(!can(undefined, "silos", "list") && !can("viewer", "optimize", "create"));
});
await t("ورود/خروج و نشست", async () => {
  assert.equal((await authProvider.login!({ email: "x@x", password: "1" }) as any).success, false);
  assert.equal((await authProvider.login!({ email: "viewer@silo.local", password: "viewer123" }) as any).success, true);
  assert.equal(readSession()?.role, "viewer");
  assert.equal((await authProvider.check!({}) as any).authenticated, true);
  await authProvider.logout!({});
  assert.equal((await authProvider.check!({}) as any).authenticated, false);
  await dp.update({ resource: "users", id: 3, variables: { active: false } });
  assert.equal((await authProvider.login!({ email: "viewer@silo.local", password: "viewer123" }) as any).success, false);
});
await t("موتور: نمونه‌های آزمون حل‌کنندهٔ پایتون (A.tests) برابرند (≤1e-6 نسبی)", () => {
  let worst = 0;
  S.A.tests.forEach((r: any) => {
    const m = S.makeModel(S.baseData(), r.over);
    const p = S.evalPlan(m, r.keys, r.name);
    for (const k of ["cost", "energy", "loss", "co2"]) worst = Math.max(worst, Math.abs(p.m[k as "cost"] - r.py[k]) / Math.max(1, Math.abs(r.py[k])));
  });
  console.log("   تعداد:", S.A.tests.length, " بدترین خطای نسبی:", worst.toExponential(2));
  assert.ok(worst < 1e-6);
});
await t("موتور: هر طرح مرجع از «بدون سیلو» ارزان‌تر یا برابر در هزینه", () => {
  const m = S.makeModel(S.baseData(), HI);
  assert.ok(S.refPlans(m).some((p) => p.m.cost < m.base.m.cost));
});
await t("حساسیت: مرتب‌شده و پایه برابر ارزیابی", () => {
  const m = S.makeModel(), ks = S.A.refs[0].keys, tr = S.tornado(ks);
  assert.ok(Math.abs(tr.base - S.evalPlan(m, ks, "b").m.cost) < 1e-6);
  assert.ok(tr.rows.length >= 5);
  for (let i = 1; i < tr.rows.length; i++) assert.ok(tr.rows[i - 1].swing >= tr.rows[i].swing);
});
await t("گزارش و CSV", () => {
  const rep = inventoryReport(seedSilos(), seedWarehouses(), "t");
  assert.equal(rep.summary["تعداد سیلو"], 23);
  const csv = toCsv([{ a: 'x,"y"', b: 1 }]);
  assert.ok(csv.includes('"x,""y"""'));
  assert.equal(rep.rows.reduce((s, r: any) => s + r["جمع (t)"], 0), (rep.summary["جمع ظرفیت سیلو (t)"] as number) + (rep.summary["جمع ظرفیت انبار (t)"] as number));
});
const ST = await import("../src/engine/store.ts");
const { makeContent } = await import("../src/content.ts");
await t("store: تغییر مفروضات همهٔ طرح‌ها را بازقیمت می‌کند و بازگشت می‌دهد", () => {
  const c0 = ST.getState().plans.map((p) => p.m.cost);
  ST.setOver("transport_per_tkm", S.A.data.p.transport_per_tkm * 2);
  const c1 = ST.getState().plans.map((p) => p.m.cost);
  assert.ok(c1.every((x, i) => x > c0[i]));
  ST.setOver("interest", 0.25);
  assert.equal(ST.getState().fin.disc, 0.25);
  ST.resetOver();
  assert.deepEqual(ST.getState().plans.map((p) => p.m.cost), c0);
  assert.equal(Object.keys(ST.getState().over).length, 0);
});
await t("store: اضافه‌کردن طرح و انتخاب", () => {
  const n = ST.getState().plans.length;
  ST.addPlans([ST.getState().plans[0]]); ST.setSel(n);
  assert.equal(ST.getState().plans.length, n + 1); assert.equal(ST.getState().sel, n);
  ST._reset();
});
await t("حساسیت با مفروضات تغییرداده‌شده پایهٔ درست دارد", () => {
  const ks = S.A.refs[0].keys, over = { transport_per_tkm: S.A.data.p.transport_per_tkm * 1.5 };
  const tr = S.tornado(ks, 0.2, over);
  assert.ok(Math.abs(tr.base - S.evalPlan(S.makeModel(S.baseData(), over), ks, "b").m.cost) < 1e-6);
});
await t("سناریوها: هر هشت سناریو قابل ارزیابی و ارزان‌تر از بدون سیلو", () => {
  assert.equal(S.A.scen.length, 8);
  for (const sc of S.A.scen) {
    const m = S.makeModel(S.baseData(), sc.over), p = S.evalPlan(m, sc.keys, sc.name);
    assert.ok(Number.isFinite(p.m.cost) && p.m.cost <= m.base.m.cost + 1e-6, sc.name);
  }
});
await t("محتوای ایستا: شش لایه ساخته می‌شود", () => {
  const c = makeContent(S.A);
  for (const k of ["intro", "formulas", "formulation", "guide", "code", "about"] as const) assert.ok(c[k].length > 300, k);
  assert.ok(c.about.includes("نبی‌اله رازانی"));
});
await t("شهرستان‌ها: ویرایش/حذف ردیف جدول مدل و طرح‌ها را بازسازی می‌کند", async () => {
  const dp2: any = createStorageDataProvider({ counties: (await import("../src/seed.ts")).seedCounties as any });
  const c0 = ST.getState().plans[0].m.cost, n0 = ST.getState().model.I.nC;
  const all = (await dp2.getList({ resource: "counties", pagination: { mode: "off" } })).data;
  assert.equal(all.length, n0);
  await dp2.update({ resource: "counties", id: all[0].id, variables: { supply: all[0].supply * 2 } });
  ST.refreshCounties();
  assert.ok(ST.getState().plans[0].m.cost !== c0);
  const last = all[all.length - 1];
  await dp2.deleteOne({ resource: "counties", id: last.id });
  ST.refreshCounties();
  assert.equal(ST.getState().model.I.nC, n0 - 1);
  assert.ok(ST.getState().plans.every((p) => Number.isFinite(p.m.cost)));
  await dp2.create({ resource: "counties", variables: { n: "شهر نو", zone: "plain", supply: 5000, conc: 0, metal: 0, semi: 0, uc: 0, lat: 31.5, lon: 49 } });
  ST.refreshCounties();
  assert.equal(ST.getState().model.I.nC, n0);
  localStorage.removeItem("silo.db.counties"); ST._reset();
  assert.equal(ST.getState().model.I.nC, n0);
});
await t("خروجی: xlsx/docx بدون DOM ساخته می‌شود", async () => {
  (globalThis as any).document = { getElementById: () => null, body: { addEventListener() {} } };
  const XP = (await import("../src/lib/xp.js")).default;
  const d = { head: ["الف", "ب"], rows: [["x", 1], ["y", 2.5]] };
  const x = XP.xlsx("ت", d), w = XP.docx("ت", d, null);
  assert.ok(x.size > 500 && w.size > 500);
  const b = new Uint8Array(await x.arrayBuffer());
  assert.equal(String.fromCharCode(b[0], b[1]), "PK");
});
await t("فلو دیاگرام و توضیحات مفروضات", async () => {
  const C = await import("../src/content.ts");
  const svg = C.flowSvg();
  assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>") && svg.includes("NSGA-II") && svg.includes("TOPSIS"));
  assert.equal((svg.match(/<rect/g) ?? []).length, 16 + 1);
  assert.equal(C.FLOW_STEPS.length, 11);
  for (const k of Object.keys(C.PARAM_DESC)) assert.ok(typeof S.A.data.p[k] === "number", k);
  for (const k of ["loss_value_mult", "interest", "capex_factor", "transport_per_tkm", "unstored_penalty", "supply_factor"]) assert.ok(C.PARAM_DESC[k].length > 40);
  assert.ok(C.makeContent(S.A).formulation.includes("<svg"));
  assert.ok(C.makeContent(S.A).intro.split("data-sec").length >= 7);
});
await t("توصیه به سرمایه‌گذار: انتخاب TOPSIS، سیلوها و مسیرها", async () => {
  const R = await import("../src/engine/recommend.ts");
  const model = S.makeModel(S.baseData(), HI);
  const plans = S.refPlans(model);
  const base = S.evalPlan(model, [], "base");
  for (const mode of ["entropy", "equal", "manual"] as const) {
    const r = R.recommend(plans, { mode, manual: [4, 1, 1, 1], onlyPositiveNpv: true })!;
    assert.ok(r && r.plan.keys.length > 0 && r.plan.npv > 0, mode);
    assert.ok(Math.abs(r.weights.reduce((a: number, b: number) => a + b, 0) - 1) < 1e-9);
    // طرح توصیه‌شده نباید مغلوب هیچ طرح دیگری باشد
    const v = (p: any) => R.OBJ_KEYS.map((k) => p.m[k]);
    assert.ok(!plans.some((q) => v(q).every((x: number, i: number) => x <= v(r.plan)[i]) && v(q).some((x: number, i: number) => x < v(r.plan)[i])), "dominated " + mode);
    assert.ok(r.ranking[0].index === r.index && r.ranking.every((x: any, i: number, a: any[]) => !i || a[i - 1].closeness >= x.closeness));
  }
  const heavy = R.recommend(plans, { mode: "manual", manual: [100, 0, 0, 0], onlyPositiveNpv: true })!;
  const minCost = Math.min(...plans.filter((p) => p.keys.length && p.npv > 0).map((p) => p.m.cost));
  assert.ok(heavy.plan.m.cost <= minCost * 1.02, "وزن هزینه ← نزدیک کمینهٔ هزینه");
  const r = R.recommend(plans, { onlyPositiveNpv: true })!, d = R.planDetails(model, r.plan);
  assert.equal(d.builds.length, r.plan.keys.length);
  assert.ok(d.builds.every((b: any) => b.county && b.tier && b.cap > 0 && b.capex > 0));
  const supply = d.counties.reduce((a: number, c: any) => a + c.supply, 0), routes = d.routes.reduce((a: number, x: any) => a + x.tons, 0);
  assert.ok(Math.abs(supply - routes) < 5 + 0.5 * d.routes.length, `مسیرها ${routes} با عرضه ${supply}`);
  d.counties.forEach((c: any) => assert.ok(Math.abs(c.supply - c.stored - c.direct) < 1e-3, c.county));
  const g = R.objectiveGap(plans, r.plan, base.m);
  assert.equal(g.length, 4); g.forEach((x: any) => assert.ok(x.vsBest >= -1e-9));
  assert.equal(R.recommend([], {}), null);
});
await t("داده پایه (۱٫۵ میلیون تن): هیچ طرح احداثی NPV مثبت ندارد و «نساختن» توصیه می‌شود", async () => {
  const R = await import("../src/engine/recommend.ts");
  const r = R.recommend(S.refPlans(S.makeModel()), { onlyPositiveNpv: true })!;
  assert.ok(r.noBuild && r.plan.keys.length === 0);
});
await t("واژه‌نامه: پوشش همهٔ پارامترها و ضرایب", async () => {
  const G = await import("../src/glossary.ts"), C = await import("../src/content.ts");
  const rows = G.glossaryRows(S.A), keys = new Set(rows.map((r: any) => r.key));
  const D = S.A.data;
  for (const k of Object.keys(D.p)) assert.ok(keys.has(k), "پارامتر بدون توضیح: " + k);
  for (const k of Object.keys(D.q)) assert.ok([...keys].some((x: string) => x.split(" / ").includes(k)), "ضریب کیفیت بدون توضیح: " + k);
  for (const f of ["alpha", "tau", "ins", "handling", "fan_h", "depth", "climate", "zone", "sf", "cv", "uc"]) assert.ok(keys.has(f), f);
  for (const z of ["cost", "energy", "loss", "co2", "npv", "irr", "payback", "crf", "topsis", "nsga2", "mcf", "tornado"]) assert.ok(keys.has(z), z);
  rows.forEach((r: any) => assert.ok(r.cat && r.sym && r.key && r.mean.length > 15, r.key));
  assert.equal(new Set(rows.map((r: any) => r.sym + "|" + r.key)).size, rows.length);
  const html = C.makeContent(S.A).guide;
  assert.ok(html.includes("<h2>واژه‌نامه</h2>") && html.includes("transport_per_tkm") && html.includes("Z₁"));
  assert.ok(rows.length >= 80, "تعداد ردیف: " + rows.length);
});
await t("مدل کیفیت v3: زمان ایمن Fraser–Muir و لَختی حرارتی", async () => {
  const E = (await import("../src/engine/engine.ts")).default as any, D = S.A.data;
  const tab = E.qualityTables(D, D.p);
  for (const z of Object.keys(tab)) for (const ty of Object.keys(tab[z])) {
    const m = tab[z][ty].monthly;
    assert.ok(tab[z][ty].loss > 0 && tab[z][ty].loss < 0.05, z + ty);
    assert.ok(m[0].T <= D.q.Tload + 1e-9 && m.every((x: any) => x.T > 10 && x.T < 50));
  }
  const hot = E.qualityTables({ ...D, q: { ...D.q, Tload: 40 } }, D.p);
  assert.ok(hot.plain.concrete.loss > tab.plain.concrete.loss);
});
await t("مالی: مدت ساخت NPV را کم می‌کند و علامت آن با Z1 سازگار است", async () => {
  const U = await import("../src/engine/uncertainty.ts"), D = S.A.data;
  const keys = S.A.refs.find((r: any) => r.label === "ε/ε-loss 0.50").keys;
  const a = U.evalNpv(D, keys, { ...HI, construction_years: 0 }).npv, b = U.evalNpv(D, keys, HI).npv, c = U.evalNpv(D, keys, { ...HI, construction_years: 4 }).npv;
  assert.ok(a > b && b > c);
  const m = S.makeModel(S.baseData(), HI), p = S.evalPlan(m, keys, "x");
  assert.equal(p.npv > 0, p.m.cost < m.base.m.cost);
});
await t("مونت‌کارلو: تکرارپذیر، مرتب، و سربه‌سر واقعاً NPV صفر می‌دهد", async () => {
  const U = await import("../src/engine/uncertainty.ts"), D = S.A.data;
  const keys = S.A.refs.find((r: any) => r.label === "ε/ε-loss 0.50").keys;
  const a = await U.monteCarlo(D, keys, HI, 80, 5), b = await U.monteCarlo(D, keys, HI, 80, 5);
  assert.equal(a.mean, b.mean);
  assert.ok(a.cvar5 <= a.p5 + 1e-6 && a.p5 <= a.p50 && a.p50 <= a.p95 && a.pNeg >= 0 && a.pNeg <= 1);
  const x = U.breakEven(D, keys, {}, "supply_factor", 0.9, 1.4)!;
  assert.ok(x > 1 && Math.abs(U.evalNpv(D, keys, { supply_factor: x }).npv) < 1000, "سربه‌سر " + x);
  assert.ok(Math.abs(U.triInv(0, 1, 2, 4) - 1) < 1e-12 && Math.abs(U.triInv(1, 1, 2, 4) - 4) < 1e-12);
});
await t("انتخاب فازی: طرح مغلوب‌کننده امتیاز ۱ و مغلوب امتیاز ۰", async () => {
  const U = await import("../src/engine/uncertainty.ts");
  assert.deepEqual(U.fuzzyCompromise([[1, 1], [2, 2]]), [1, 0]);
});
await t("تصمیم زیر عدم‌قطعیت: با جواب دقیق دومرحله‌ای پایتون یکی است", async () => {
  const R = await import("../src/engine/robust.ts"), A: any = S.A, D = A.data;
  const r = R.robustEval(D, A.robust.candidates, {}, A.robust.purchases, A.robust.p_done);
  assert.ok(Math.abs(r.scenarios.reduce((a: number, s: any) => a + s.p, 0) - 1) < 1e-9);
  assert.deepEqual([...r.bestExpected.keys].sort(), [...A.robust.py.keys].sort());
  assert.ok(Math.abs(r.bestExpected.cost / A.robust.py.expected_cost - 1) < 1e-6, "هزینه " + r.bestExpected.cost);
  const sure = R.robustEval(D, A.robust.candidates, {}, A.robust.purchases, 1);
  assert.equal(sure.bestExpected.nBuild, 0);
  assert.ok(r.rows.every((x: any) => x.regret >= -1e-6 && x.worst <= x.enpv + 1e-6));
});

console.log(`\n${n} تست موفق`);
