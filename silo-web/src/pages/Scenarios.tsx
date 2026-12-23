import { useMemo, useRef, useState } from "react";
import { PageContainer, ProTable } from "@ant-design/pro-components";
import { Button, InputNumber, Progress, Space } from "antd";
import ENG from "../engine/engine.ts";
import { A, bn, evalPlan, fmt, makeModel, baseData, type PlanEval } from "../engine/service.ts";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { addPlans } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";
import { usePerm } from "../components/usePerm.ts";

export default function Scenarios() {
  const { model, plans } = useStore();
  const canRun = usePerm("optimize", "create");
  const [pop, setPop] = useState(30), [gens, setGens] = useState(20), [prog, setProg] = useState(0), [busy, setBusy] = useState(false);
  const cancel = useRef(false);

  const scen = useMemo(() => (A.scen as { name: string; over: Record<string, number>; keys: string[] }[]).map((s) => {
    const m = makeModel(baseData(), s.over);
    const p = evalPlan(m, s.keys, s.name);
    return { name: s.name, base: m.base.m.cost, cost: p.m.cost, loss: p.m.loss, co2: p.m.co2, n: p.keys.filter((k) => k.startsWith("n|")).length, npv: p.npv };
  }), []);

  async function run() {
    setBusy(true); cancel.current = false;
    const res = await ENG.nsga2(model.I, { pop, gens, seed: (Date.now() % 9973) + 1 },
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

  return (
    <PageContainer title="اهداف و سناریوها">
      <Space wrap style={{ marginBottom: 12 }}>
        {canRun ? <>
          جمعیت <InputNumber min={10} max={120} value={pop} onChange={(v) => setPop(v ?? 30)} />
          نسل <InputNumber min={5} max={100} value={gens} onChange={(v) => setGens(v ?? 20)} />
          <Button type="primary" loading={busy} onClick={run}>اجرای NSGA-II (طرح‌های جدید به جدول خروجی‌ها افزوده می‌شود)</Button>
          {busy && <Button onClick={() => (cancel.current = true)}>توقف</Button>}
        </> : <span>اجرای بهینه‌سازی برای این نقش مجاز نیست.</span>}
      </Space>
      {busy && <Progress percent={prog} />}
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
    </PageContainer>
  );
}
