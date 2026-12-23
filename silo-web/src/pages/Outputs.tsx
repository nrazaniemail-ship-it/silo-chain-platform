import { PageContainer, ProCard, ProTable, StatisticCard } from "@ant-design/pro-components";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { PlanPicker } from "../components/PlanPicker.tsx";
import { bn, fmt, type PlanEval } from "../engine/service.ts";
import { setSel } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";

export default function Outputs() {
  const { plans, sel, model } = useStore();
  const p = plans[sel], b = model.base.m;
  const { Statistic } = StatisticCard;
  return (
    <PageContainer title="خروجی‌ها" extra={<PlanPicker />}>
      <ProCard gutter={[16, 16]} wrap ghost>
        <StatisticCard colSpan={{ xs: 24, sm: 12, lg: 6 }} statistic={{ title: "هزینه کل (میلیارد تومان)", value: fmt(bn(p.m.cost)), description: <Statistic title="نسبت به بدون سیلو" value={`${fmt((1 - p.m.cost / b.cost) * 100, 1)}٪ کمتر`} /> }} />
        <StatisticCard colSpan={{ xs: 24, sm: 12, lg: 6 }} statistic={{ title: "ضایعات (تن)", value: fmt(p.m.loss), description: <Statistic title="بدون سیلو" value={fmt(b.loss)} /> }} />
        <StatisticCard colSpan={{ xs: 24, sm: 12, lg: 6 }} statistic={{ title: "CO₂ (تن)", value: fmt(p.m.co2), description: <Statistic title="انرژی (GWh)" value={fmt(p.m.energy / 1e6, 2)} /> }} />
        <StatisticCard colSpan={{ xs: 24, sm: 12, lg: 6 }} statistic={{ title: "ارزش فعلی خالص (میلیارد تومان)", value: fmt(bn(p.npv)), description: <Statistic title="سرمایه‌گذاری" value={fmt(bn(p.capex))} /> }} />
      </ProCard>
      <ProTable<PlanEval> style={{ marginTop: 16 }} rowKey="label" search={false} options={false} pagination={{ pageSize: 8 }} dataSource={plans} headerTitle="جدول طرح‌ها"
        toolBarRender={() => [<ExportButtons key="e" title="جدول طرح‌ها" getData={() => ({ head: ["طرح", "هزینه (میلیارد تومان)", "ضایعات (t)", "CO₂ (t)", "NPV (میلیارد تومان)", "سیلوی جدید"], rows: plans.map((r) => [r.label, Math.round(bn(r.m.cost)), Math.round(r.m.loss), Math.round(r.m.co2), Math.round(bn(r.npv)), r.keys.filter((k) => k.startsWith("n|")).length]) })} />]}
        onRow={(r) => ({ onClick: () => setSel(plans.indexOf(r)) })}
        rowClassName={(r) => (plans.indexOf(r) === sel ? "ant-table-row-selected" : "")}
        columns={[
          { title: "طرح", dataIndex: "label" },
          { title: "هزینه (میلیارد تومان)", render: (_, r) => fmt(bn(r.m.cost)), sorter: (a, c) => a.m.cost - c.m.cost },
          { title: "ضایعات t", render: (_, r) => fmt(r.m.loss), sorter: (a, c) => a.m.loss - c.m.loss },
          { title: "CO₂ t", render: (_, r) => fmt(r.m.co2), sorter: (a, c) => a.m.co2 - c.m.co2 },
          { title: "NPV (میلیارد)", render: (_, r) => fmt(bn(r.npv)), sorter: (a, c) => a.npv - c.npv },
          { title: "سیلوی جدید", render: (_, r) => r.keys.filter((k) => k.startsWith("n|")).length },
        ]} />
    </PageContainer>
  );
}
