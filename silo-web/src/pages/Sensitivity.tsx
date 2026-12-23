import { useMemo } from "react";
import { PageContainer, ProCard } from "@ant-design/pro-components";
import { Tornado } from "../components/Charts.tsx";
import { PlanPicker } from "../components/PlanPicker.tsx";
import { bn, fmt, tornado } from "../engine/service.ts";
import { useStore } from "../engine/useStore.ts";

export default function Sensitivity() {
  const { plans, sel, over } = useStore();
  const keys = plans[sel].keys;
  const tr = useMemo(() => tornado(keys, 0.2, over), [keys, over]);
  return (
    <PageContainer title="تحلیل حساسیت" extra={<PlanPicker />}>
      <ProCard bordered title={`حساسیت هزینهٔ کل به ±۲۰٪ هر پارامتر (پایه: ${fmt(bn(tr.base))} میلیارد تومان)`}>
        <Tornado base={tr.base} rows={tr.rows} />
        <div style={{ fontSize: 12, marginTop: 8 }}>سبز: کاهش هزینه · قرمز: افزایش هزینه. ترتیب بر اساس دامنهٔ اثر است.</div>
      </ProCard>
    </PageContainer>
  );
}
