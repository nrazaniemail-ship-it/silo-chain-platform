import { useEffect, useMemo, useState } from "react";
import { useDataProvider } from "@refinedev/core";
import { PageContainer, ProCard } from "@ant-design/pro-components";
import { Col, Row } from "antd";
import { BarChart, Scatter } from "../components/Charts.tsx";
import { PlanPicker } from "../components/PlanPicker.tsx";
import { bn } from "../engine/service.ts";
import { setSel } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";

export default function ChartsPage() {
  const dp = useDataProvider()();
  const { plans, sel } = useStore();
  const [silos, setSilos] = useState<any[]>([]);
  useEffect(() => { dp.getList({ resource: "silos", pagination: { mode: "off" } as any }).then((r) => setSilos(r.data as any)); }, [dp]);
  const byCounty = useMemo(() => {
    const m: Record<string, number> = {};
    silos.forEach((s) => (m[s.county] = (m[s.county] ?? 0) + s.capacity));
    return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [silos]);
  const c = plans[sel].e.comp as Record<string, number>;
  const comp = [["حمل‌ونقل", c.trans], ["بهره‌برداری", c.opex], ["انرژی", c.energy], ["ارزش ضایعات ذخیره‌شده", c.lossv], ["جریمه ذخیره‌نشده", c.unst]].map(([label, v]) => ({ label: label as string, value: bn(v as number) }));
  return (
    <PageContainer title="نمودارها" extra={<PlanPicker />}>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}><ProCard bordered title="هزینه در برابر CO₂"><Scatter sel={sel} onPick={setSel} xl="هزینه (میلیارد تومان)" yl="CO₂ (تن)" pts={plans.map((x) => ({ x: bn(x.m.cost), y: x.m.co2, label: x.label }))} /></ProCard></Col>
        <Col xs={24} lg={12}><ProCard bordered title="هزینه در برابر ضایعات"><Scatter sel={sel} onPick={setSel} xl="هزینه (میلیارد تومان)" yl="ضایعات (t)" pts={plans.map((x) => ({ x: bn(x.m.cost), y: x.m.loss, label: x.label }))} /></ProCard></Col>
        <Col xs={24} lg={12}><ProCard bordered title="تجزیهٔ هزینهٔ عملیاتی طرح انتخابی (میلیارد تومان)"><BarChart data={comp} /></ProCard></Col>
        <Col xs={24} lg={12}><ProCard bordered title="ظرفیت سیلوهای ثبت‌شده به تفکیک شهرستان (تن)"><BarChart data={byCounty} /></ProCard></Col>
      </Row>
    </PageContainer>
  );
}
