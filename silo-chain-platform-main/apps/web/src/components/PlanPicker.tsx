import { Select, Space } from "antd";
import { setSel } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";
import { bn, fmt } from "../engine/service.ts";

export function PlanPicker() {
  const { plans, sel } = useStore();
  return (
    <Space>
      <span>طرح انتخابی:</span>
      <Select style={{ minWidth: 300 }} value={sel} onChange={setSel}
        options={plans.map((x, i) => ({ value: i, label: `${x.label} — ${fmt(bn(x.m.cost))} میلیارد` }))} />
    </Space>
  );
}
