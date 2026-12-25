import { PageContainer, ProCard } from "@ant-design/pro-components";
import { NetworkMap } from "../components/NetworkMap.tsx";
import { PlanPicker } from "../components/PlanPicker.tsx";
import { useStore } from "../engine/useStore.ts";

export default function Network() {
  const { model, plans, sel } = useStore();
  return (
    <PageContainer title="شبکه زنجیره" extra={<PlanPicker />}>
      <ProCard bordered title="جریان خرید ← سیلو ← مقصد روی نقشهٔ خوزستان">
        <NetworkMap model={model} plan={plans[sel]} />
        <div style={{ fontSize: 12, marginTop: 6 }}>● شهرستان · ■ مقصد · ▲ سیلو (قرمز: جدید) · آبی: شهرستان←سیلو · نارنجی: سیلو←مقصد</div>
      </ProCard>
    </PageContainer>
  );
}
