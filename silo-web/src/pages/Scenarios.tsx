import { useMemo, useRef, useState } from "react";
import { PageContainer, ProTable } from "@ant-design/pro-components";
import { Alert, Button, Card, Checkbox, Col, InputNumber, Progress, Radio, Row, Space, Statistic, Tabs, Tag, Typography } from "antd";
import ENG from "../engine/engine.ts";
import { A, bn, evalPlan, fmt, makeModel, baseData, type PlanEval } from "../engine/service.ts";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { addPlans } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";
import { usePerm } from "../components/usePerm.ts";
import { objectiveGap, planDetails, recommend, type WeightMode, Z_LABEL } from "../engine/recommend.ts";

export default function Scenarios() {
  const { model, plans } = useStore();
  const canRun = usePerm("optimize", "create");
  const [pop, setPop] = useState(30), [gens, setGens] = useState(20), [prog, setProg] = useState(0), [busy, setBusy] = useState(false);
  const cancel = useRef(false);
  const [mode, setMode] = useState<WeightMode>("entropy");
  const [manual, setManual] = useState<number[]>([1, 1, 1, 1]);
  const [posNpv, setPosNpv] = useState(true);
  const base = useMemo(() => evalPlan(model, [], "بدون سیلوی جدید"), [model]);
  const reco = useMemo(() => recommend(plans, { mode, manual, onlyPositiveNpv: posNpv }), [plans, mode, manual, posNpv]);
  const det = useMemo(() => (reco ? planDetails(model, reco.plan) : null), [reco, model]);
  const gap = useMemo(() => (reco ? objectiveGap(plans, reco.plan, base.m) : []), [reco, plans, base]);

  const scen = useMemo(() => (A.scen as { name: string; over: Record<string, number>; keys: string[] }[]).map((s) => {
    const m = makeModel(baseData(), s.over);
    const p = evalPlan(m, s.keys, s.name);
    return { name: s.name, base: m.base.m.cost, cost: p.m.cost, loss: p.m.loss, co2: p.m.co2, n: p.keys.filter((k) => k.startsWith("n|")).length, npv: p.npv };
  }), []);

  async function run() {
    setBusy(true); cancel.current = false;
    const res = await ENG.nsga2(model.I, { pop, gens, seed: (Date.now() % 9973) + 1, seeds: plans.map((p) => p.keys) },
      async (g: number, n: number) => { setProg(Math.round((g / n) * 100)); await new Promise((r) => setTimeout(r, 0)); return !cancel.current; });
    setBusy(false); setProg(0);
    if (!res) return;
    const nd = ENG.nondominated(res.map((c: any) => ENG.OBJ.map((k: string) => c.e.m[k])));
    const have = new Set(plans.map((x) => ENG.keyStr(new Set(x.keys))));
    const add: PlanEval[] = [];
    res.forEach((c: any, i: number) => {
      if (!nd[i]) return;
      const ks = [...c.s].sort(), k = ks.join(",");
      if (have.has(k)) return; have.add(k);
      add.push(evalPlan(model, ks, `NSGA-II #${add.length + 1}`));
    });
    addPlans(add.slice(0, 40));
  }

  const scenTable = (
      <ProTable rowKey="name" search={false} options={false} pagination={false} dataSource={scen} headerTitle="هشت سناریو (طرح مرجع هر سناریو)"
        toolBarRender={() => [<ExportButtons key="e" title="هشت سناریو" getData={() => ({ head: ["سناریو", "هزینهٔ بدون سیلو (میلیارد)", "هزینهٔ طرح (میلیارد)", "صرفه‌جویی (٪)", "ضایعات (t)", "CO₂ (t)", "سیلوی جدید", "NPV (میلیارد)"], rows: scen.map((r) => [r.name, Math.round(bn(r.base)), Math.round(bn(r.cost)), Math.round((1 - r.cost / r.base) * 1000) / 10, Math.round(r.loss), Math.round(r.co2), r.n, Math.round(bn(r.npv))]) })} />]}
        columns={[
          { title: "سناریو", dataIndex: "name" },
          { title: "هزینهٔ بدون سیلو", render: (_, r) => fmt(bn(r.base)) },
          { title: "هزینهٔ طرح (میلیارد)", render: (_, r) => fmt(bn(r.cost)) },
          { title: "صرفه‌جویی", render: (_, r) => `${fmt((1 - r.cost / r.base) * 100, 1)}٪` },
          { title: "ضایعات t", render: (_, r) => fmt(r.loss) },
          { title: "CO₂ t", render: (_, r) => fmt(r.co2) },
          { title: "سیلوی جدید", dataIndex: "n" },
          { title: "NPV (میلیارد)", render: (_, r) => fmt(bn(r.npv)) },
        ]} />
  );
  const N = (x: number, d = 0) => fmt(x, d);
  const pct = (x: number) => `${x > 0 ? "+" : ""}${fmt(x * 100, 1)}٪`;

  const recoTab = !reco || !det ? <Alert type="warning" message="طرحی برای توصیه موجود نیست؛ ابتدا بهینه‌سازی را اجرا کنید." /> : (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      <Typography.Paragraph style={{ marginBottom: 0 }}>
        <b>مسئله:</b> کدام سیلوهای جدید یا تبدیلی، در کدام شهرستان و با چه ردهٔ ظرفیتی ساخته شود، و محصول هر شهرستان از کدام سیلو به کدام مقصد برود، تا هم‌زمان
        {" "}چهار هدف کمینه شود: هزینهٔ کل (Z₁)، انرژی (Z₂)، ضایعات (Z₃) و انتشار CO₂ (Z₄).
        {" "}پاسخ از میان <b>{N(reco.front)}</b> طرح غیرمغلوب (جبهه پارتو؛ از {N(reco.pool)} طرح بررسی‌شده) با روش TOPSIS انتخاب شده است.
      </Typography.Paragraph>
      <Card size="small" title="شیوهٔ وزن‌دهی به اهداف">
        <Space wrap align="center">
          <Radio.Group value={mode} onChange={(e) => setMode(e.target.value)} optionType="button" buttonStyle="solid"
            options={[{ label: "آنتروپی (خودکار)", value: "entropy" }, { label: "وزن برابر", value: "equal" }, { label: "وزن دستی", value: "manual" }]} />
          {mode === "manual" && (["cost", "energy", "loss", "co2"] as const).map((k, i) => (
            <span key={k}>{Z_LABEL[k]} <InputNumber min={0} max={100} size="small" value={manual[i]} onChange={(v) => setManual(manual.map((x, j) => (j === i ? v ?? 0 : x)))} /></span>
          ))}
          <Checkbox checked={posNpv} onChange={(e) => setPosNpv(e.target.checked)}>فقط طرح‌های با NPV مثبت</Checkbox>
        </Space>
        <div style={{ marginTop: 8 }}>
          وزن‌های نهایی: {(["cost", "energy", "loss", "co2"] as const).map((k, i) => <Tag key={k}>{Z_LABEL[k]}: {fmt(reco.weights[i] * 100, 0)}٪</Tag>)}
          {reco.relaxed && !reco.noBuild && <Tag color="orange">هیچ طرحی NPV مثبت نداشت؛ شرط NPV کنار گذاشته شد</Tag>}
        </div>
      </Card>

      {reco.noBuild && <Alert type="warning" showIcon message="با داده‌های فعلی هیچ طرح احداثی NPV مثبت ندارد."
        description={posNpv ? "توصیه: سیلوی جدید ساخته نشود. این توصیه فقط برای دادهٔ پایهٔ قطعی است؛ «تصمیم زیر عدم‌قطعیت» در صفحهٔ عدم‌قطعیت را هم ببینید و خرید سالانه و تکمیل ظرفیت در دست احداث را با دادهٔ واقعی بررسی کنید." : "طرح زیر فقط بهترین مصالحهٔ چهار هدف است و توجیه مالی ندارد."} />}
      {!(reco.noBuild && posNpv) && <Alert type={reco.fuzzy.agree ? "success" : "warning"} showIcon message={reco.fuzzy.agree ? "روش فازی همین طرح را برمی‌گزیند (هم‌رأی با TOPSIS)." : `روش فازی طرح دیگری برمی‌گزیند: ${reco.fuzzy.label}؛ انتخاب به روش تصمیم‌گیری حساس است.`} />}
      <Card size="small" title={<>طرح توصیه‌شده: <Tag color="green">{reco.plan.label}</Tag> {!(reco.noBuild && posNpv) && <>نزدیکی به ایده‌آل (TOPSIS): {fmt(reco.closeness, 3)}</>}</>}>
        <Row gutter={[12, 12]}>
          <Col xs={12} md={6}><Statistic title="سیلوی جدید / تبدیلی" value={det.builds.length} formatter={(v) => fmt(Number(v))} /></Col>
          <Col xs={12} md={6}><Statistic title="سرمایه‌گذاری (میلیارد تومان)" value={bn(reco.plan.capex)} formatter={(v) => fmt(Number(v))} /></Col>
          <Col xs={12} md={6}><Statistic title="NPV (میلیارد تومان)" value={bn(reco.plan.npv)} formatter={(v) => fmt(Number(v))} /></Col>
          <Col xs={12} md={6}><Statistic title="IRR / دورهٔ بازگشت" value={reco.plan.keys.length ? `${fmt(reco.plan.irr * 100, 1)}٪ / ${fmt(reco.plan.payback, 1)} سال` : "—"} /></Col>
        </Row>
        <ProTable rowKey="key" search={false} options={false} pagination={false} size="small" style={{ marginTop: 12 }}
          dataSource={gap} headerTitle="چهار هدف: طرح توصیه‌شده در برابر «بدون سیلوی جدید» و بهترین مقدار موجود"
          toolBarRender={() => [<ExportButtons key="e" title="اهداف چهارگانه طرح توصیه‌شده" getData={() => ({
            head: ["هدف", "واحد", "طرح توصیه‌شده", "بدون سیلوی جدید", "تغییر نسبت به بدون سیلو (٪)", "بهترین مقدار در طرح‌ها", "فاصله تا بهترین (٪)"],
            rows: gap.map((g) => [g.label, g.unit, Math.round(g.key === "cost" ? bn(g.value) : g.value), Math.round(g.key === "cost" ? bn(g.base) : g.base), Math.round(g.vsBase * 1000) / 10, Math.round(g.key === "cost" ? bn(g.best) : g.best), Math.round(g.vsBest * 1000) / 10]) })} />]}
          columns={[
            { title: "هدف", dataIndex: "label" }, { title: "واحد", dataIndex: "unit" },
            { title: "طرح توصیه‌شده", render: (_, g) => N(g.key === "cost" ? bn(g.value) : g.value) },
            { title: "بدون سیلوی جدید", render: (_, g) => N(g.key === "cost" ? bn(g.base) : g.base) },
            { title: "تغییر", render: (_, g) => <Tag color={g.vsBase <= 0 ? "green" : "orange"}>{pct(g.vsBase)}</Tag> },
            { title: "بهترین مقدار", render: (_, g) => N(g.key === "cost" ? bn(g.best) : g.best) },
            { title: "فاصله تا بهترین", render: (_, g) => pct(g.vsBest) },
          ]} />
        <Typography.Text type="secondary">Z₂ و Z₄ معمولاً با ساخت سیلو کمی افزایش می‌یابند (تهویه و جابه‌جایی)، اما Z₁ و Z₃ کاهش می‌یابند؛ همین تعارض را TOPSIS موازنه می‌کند.</Typography.Text>
      </Card>

      <ProTable rowKey="key" search={false} options={false} pagination={false} size="small" dataSource={det.builds}
        headerTitle="الف) کدام سیلو، در کدام شهرستان، با چه رده‌ای ساخته یا تبدیل شود"
        toolBarRender={() => [<ExportButtons key="e" title="سیلوهای پیشنهادی (جدید و تبدیلی)" getData={() => ({
          head: ["شهرستان", "اقدام", "جنس", "رده / ظرفیت", "ظرفیت (t)", "سرمایه (میلیارد)", "ذخیره سالانه (t)", "بهره‌برداری (٪)"],
          rows: det.builds.map((b) => [b.county, b.action, b.material, b.tier, b.cap, Math.round(bn(b.capex) * 10) / 10, Math.round(b.stored), Math.round(b.util * 100)]) })} />]}
        columns={[
          { title: "شهرستان", dataIndex: "county" },
          { title: "اقدام", dataIndex: "action", render: (_, b) => <Tag color={b.action === "جدید" ? "blue" : "purple"}>{b.action}</Tag> },
          { title: "جنس", dataIndex: "material" }, { title: "رده / ظرفیت", dataIndex: "tier" },
          { title: "ظرفیت (t)", render: (_, b) => N(b.cap) },
          { title: "سرمایه (میلیارد تومان)", render: (_, b) => N(bn(b.capex), 1) },
          { title: "ذخیرهٔ سالانه (t)", render: (_, b) => N(b.stored) },
          { title: "بهره‌برداری", render: (_, b) => `${N(b.util * 100)}٪` },
        ]} />

      <ProTable rowKey="county" search={false} options={false} pagination={{ pageSize: 10 }} size="small" dataSource={det.counties}
        headerTitle="ب) خلاصهٔ محصول هر شهرستان"
        toolBarRender={() => [<ExportButtons key="e" title="خلاصه محصول هر شهرستان" getData={() => ({
          head: ["شهرستان", "عرضه (t)", "ذخیره در سیلو (t)", "ارسال مستقیم (t)", "سیلوهای مقصد"],
          rows: det.counties.map((c) => [c.county, Math.round(c.supply), Math.round(c.stored), Math.round(c.direct), c.silos]) })} />]}
        columns={[
          { title: "شهرستان", dataIndex: "county" }, { title: "عرضه (t)", render: (_, c) => N(c.supply) },
          { title: "ذخیره در سیلو (t)", render: (_, c) => N(c.stored) }, { title: "ارسال مستقیم (t)", render: (_, c) => N(c.direct) },
          { title: "سیلو(های) مورد استفاده", dataIndex: "silos" },
        ]} />

      <ProTable rowKey={(r) => `${r.county}|${r.silo}|${r.dest}`} search={false} options={false} pagination={{ pageSize: 15 }} size="small" dataSource={det.routes}
        headerTitle="پ) مسیر محصول: شهرستان ← سیلو ← مقصد (آسیاب / خروج / بندر)"
        toolBarRender={() => [<ExportButtons key="e" title="مسیر محصول هر شهرستان" getData={() => ({
          head: ["شهرستان", "سیلو", "مقصد", "مقدار (t)", "مسافت (km)"],
          rows: det.routes.map((r) => [r.county, r.silo, r.dest, Math.round(r.tons), Math.round(r.km)]) })} />]}
        columns={[
          { title: "شهرستان مبدأ", dataIndex: "county", filters: det.counties.map((c) => ({ text: c.county, value: c.county })), onFilter: (v, r) => r.county === v },
          { title: "سیلو", dataIndex: "silo", render: (_, r) => (r.direct ? <Tag>{r.silo}</Tag> : r.silo) },
          { title: "مقصد", dataIndex: "dest" }, { title: "مقدار (t)", render: (_, r) => N(r.tons), sorter: (a, b) => a.tons - b.tons },
          { title: "مسافت کل (km)", render: (_, r) => N(r.km) },
        ]} />
      <Typography.Text type="secondary">
        مسیرها از جواب مسئلهٔ شار با کمینه‌هزینه به‌دست آمده‌اند؛ سهم هر مقصد از خروجی یک سیلو به‌نسبت جریان آن سیلو تقسیم شده است. داده‌ها فرضی [ف] هستند و برای تصمیم نهایی باید با داده‌های واقعی جایگزین شوند.
      </Typography.Text>

      <ProTable rowKey="index" search={false} options={false} pagination={{ pageSize: 8 }} size="small" dataSource={reco.ranking}
        headerTitle="رتبه‌بندی طرح‌های جبههٔ پارتو (TOPSIS)"
        toolBarRender={() => [<ExportButtons key="e" title="رتبه بندی طرح ها (TOPSIS)" getData={() => ({
          head: ["رتبه", "طرح", "نزدیکی به ایده‌آل", "تعداد سیلو", "هزینه (میلیارد)", "انرژی (kWh)", "ضایعات (t)", "CO₂ (t)", "NPV (میلیارد)"],
          rows: reco.ranking.map((r, i) => [i + 1, r.label, Math.round(r.closeness * 1000) / 1000, r.nBuild, Math.round(bn(r.cost)), Math.round(r.energy), Math.round(r.loss), Math.round(r.co2), Math.round(bn(r.npv))]) })} />]}
        columns={[
          { title: "رتبه", render: (_, __, i) => N(i + 1), width: 60 }, { title: "طرح", dataIndex: "label" },
          { title: "نزدیکی", render: (_, r) => fmt(r.closeness, 3) }, { title: "سیلو", render: (_, r) => N(r.nBuild) },
          { title: "Z₁ (میلیارد)", render: (_, r) => N(bn(r.cost)) }, { title: "Z₂ kWh", render: (_, r) => N(r.energy) },
          { title: "Z₃ t", render: (_, r) => N(r.loss) }, { title: "Z₄ t", render: (_, r) => N(r.co2) }, { title: "NPV", render: (_, r) => N(bn(r.npv)) },
        ]} />
    </Space>
  );

  return (
    <PageContainer title="اهداف و سناریوها">
      <Space wrap style={{ marginBottom: 12 }}>
        {canRun ? <>
          جمعیت <InputNumber min={10} max={120} value={pop} onChange={(v) => setPop(v ?? 30)} />
          نسل <InputNumber min={5} max={100} value={gens} onChange={(v) => setGens(v ?? 20)} />
          <Button type="primary" loading={busy} onClick={run}>اجرای NSGA-II (طرح‌های جدید به جدول خروجی‌ها و توصیه افزوده می‌شود)</Button>
          {busy && <Button onClick={() => (cancel.current = true)}>توقف</Button>}
        </> : <span>اجرای بهینه‌سازی برای این نقش مجاز نیست.</span>}
      </Space>
      {busy && <Progress percent={prog} />}
      <Tabs defaultActiveKey="reco" items={[
        { key: "reco", label: "توصیه به سرمایه‌گذار", children: recoTab },
        { key: "scen", label: "هشت سناریو", children: scenTable },
      ]} />
    </PageContainer>
  );
}
