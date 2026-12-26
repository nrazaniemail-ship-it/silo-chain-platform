import { useEffect, useState } from "react";
import { PageContainer, ProCard, ProTable, StatisticCard } from "@ant-design/pro-components";
import { Alert, Button, Progress } from "antd";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { PlanPicker } from "../components/PlanPicker.tsx";
import { baseData, bn, fmt } from "../engine/service.ts";
import { RobustDecision } from "../components/RobustDecision.tsx";
import { breakEven, monteCarlo, ranges } from "../engine/uncertainty.ts";
import { useStore } from "../engine/useStore.ts";

const BE: [string, string, number, number][] = [
  ["unstored_penalty", "جریمهٔ ذخیره‌نشده (م.ت./تن)", 0, 40], ["supply_factor", "ضریب عرضه", 0.5, 1.3],
  ["capex_factor", "ضریب هزینهٔ احداث", 0.5, 4], ["interest", "نرخ تنزیل واقعی", 0.02, 0.8],
];

export default function Uncertainty() {
  const { plans, sel, over } = useStore();
  const keys = plans[sel].keys;
  const [res, setRes] = useState<any>(null);
  const [prog, setProg] = useState<number | null>(null);
  useEffect(() => setRes(null), [keys, over]);
  const run = async () => {
    setProg(0);
    const D = baseData();
    const mc = await monteCarlo(D, keys, over, 400, 12345, async (f) => { setProg(f); await new Promise((r) => setTimeout(r, 0)); });
    const be = BE.map(([k, label, lo, hi]) => ({ k, label, now: over[k] ?? D.p[k], value: breakEven(D, keys, over, k, lo, hi) }));
    setRes({ ...mc, be, ranges: ranges(D, over) });
    setProg(null);
  };
  if (!keys.length) return <PageContainer title="عدم‌قطعیت" extra={<PlanPicker />}><Alert type="info" message="طرح انتخابی سیلوی جدیدی ندارد؛ برای شبیه‌سازی مونت‌کارلو طرح دیگری برگزینید." /><RobustDecision over={over} /></PageContainer>;
  return (
    <PageContainer title="عدم‌قطعیت" extra={<PlanPicker />}>
      <Button type="primary" onClick={run} loading={prog !== null}>اجرای شبیه‌سازی (۴۰۰ نمونه)</Button>
      {prog !== null && <Progress percent={Math.round(prog * 100)} />}
      {res && (
        <>
          <StatisticCard.Group style={{ marginTop: 12 }}>
            <StatisticCard statistic={{ title: "NPV میانه (میلیارد تومان)", value: fmt(bn(res.p50)) }} />
            <StatisticCard statistic={{ title: "بازهٔ ۵ تا ۹۵ درصد", value: `${fmt(bn(res.p5))} تا ${fmt(bn(res.p95))}` }} />
            <StatisticCard statistic={{ title: "احتمال NPV منفی", value: `${fmt(res.pNeg * 100)}٪` }} />
            <StatisticCard statistic={{ title: "CVaR ۵٪", value: fmt(bn(res.cvar5)) }} />
          </StatisticCard.Group>
          <ProCard bordered title="نقطهٔ سربه‌سر (NPV = ۰)" style={{ marginTop: 12 }}>
            <ProTable rowKey="k" search={false} options={false} pagination={false} dataSource={res.be}
              toolBarRender={() => [<ExportButtons key="e" title="نقطه سربه‌سر" getData={() => ({ head: ["پارامتر", "مقدار فعلی", "سربه‌سر"], rows: res.be.map((r: any) => [r.label, r.now, r.value ?? "—"]) })} />]}
              columns={[{ title: "پارامتر", dataIndex: "label" }, { title: "مقدار فعلی", render: (_: any, r: any) => fmt(r.now, 3) }, { title: "سربه‌سر", render: (_: any, r: any) => (r.value === null ? "در بازه تغییر علامت ندارد" : fmt(r.value, 3)) }]} />
          </ProCard>
          <ProCard bordered title="اثرگذاری پارامترها (همبستگی رتبه‌ای با NPV)" style={{ marginTop: 12 }}>
            <ProTable rowKey="key" search={false} options={false} pagination={false} dataSource={res.importance}
              toolBarRender={() => [<ExportButtons key="e" title="اثرگذاری پارامترها" getData={() => ({ head: ["پارامتر", "کمینه", "محتمل", "بیشینه", "همبستگی"], rows: res.importance.map((r: any) => [r.label, r.lo, r.mode, r.hi, Math.round(r.rho * 100) / 100]) })} />]}
              columns={[{ title: "پارامتر", dataIndex: "label" }, { title: "کمینه", render: (_: any, r: any) => fmt(r.lo, 4) }, { title: "محتمل", render: (_: any, r: any) => fmt(r.mode, 4) }, { title: "بیشینه", render: (_: any, r: any) => fmt(r.hi, 4) }, { title: "همبستگی", render: (_: any, r: any) => fmt(r.rho, 2) }]} />
          </ProCard>
          <Alert type="warning" showIcon style={{ marginTop: 12 }} message="بازه‌ها فرضی‌اند [ف] و پارامترها مستقل از هم نمونه‌گیری می‌شوند." />
        </>
      )}
      <RobustDecision over={over} />
    </PageContainer>
  );
}
