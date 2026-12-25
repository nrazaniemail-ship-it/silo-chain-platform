import { PageContainer, ProTable } from "@ant-design/pro-components";
import { Alert, Button, InputNumber, Tag } from "antd";
import { A, fmt } from "../engine/service.ts";
import { GROUP_DESC, PARAM_DESC } from "../content.ts";
import { resetOver, setOver } from "../engine/store.ts";
import { useStore } from "../engine/useStore.ts";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { usePerm } from "../components/usePerm.ts";

const LABEL: Record<string, [string, string]> = {
  loss_value_mult: ["ضریب ارزش ضایعه", "ف"], interest: ["نرخ بهره / تنزیل (سالانه)", "ف"], life_years: ["عمر مفید (سال)", "ف"], construction_years: ["مدت ساخت (سال)", "ف"],
  capex_factor: ["ضریب هزینهٔ احداث", "ف"], transport_per_tkm: ["هزینهٔ حمل (م.ت./تن·km)", "ف"], road_factor: ["ضریب مسیر جاده‌ای", "ف"],
  price_per_t: ["قیمت گندم (م.ت./تن)", "م"], energy_tariff: ["تعرفهٔ انرژی (م.ت./kWh)", "ف"], unstored_penalty: ["جریمهٔ ذخیره‌نشده (م.ت./تن)", "ف"],
  open_loss_frac: ["ضایعات فضای باز (کسر)", "ف"], supply_factor: ["ضریب عرضه (خرید)", "م"], max_link_km: ["حداکثر فاصلهٔ حمل (km)", "ف"],
  ef_transport_kg_per_tkm: ["ضریب انتشار حمل (kg CO₂/t·km)", "ف"], ef_grid_kg_per_kwh: ["ضریب انتشار شبکه برق (kg/kWh)", "م"],
};
const P = A.data.p as Record<string, any>;
const rows = Object.keys(LABEL).filter((k) => typeof P[k] === "number").map((k) => ({ key: k, label: LABEL[k][0], tag: LABEL[k][1], def: P[k] as number, desc: PARAM_DESC[k] ?? "" }));

const grouped = ["turnover", "capex_per_t", "opex_per_t"].flatMap((g) => Object.entries(P[g] as Record<string, number>).map(([t, v]) => ({
  k: g + t, g: ({ turnover: "گردش سالانه", capex_per_t: "سرمایه/تن (م.ت.)", opex_per_t: "بهره‌برداری/تن (م.ت.)" } as any)[g], d: GROUP_DESC[g], t: ({ concrete: "بتنی", metal: "فلزی", semi: "نیمه‌صنعتی", conv: "تبدیلی" } as any)[t] ?? t, v })));

export default function Assumptions() {
  const { over } = useStore();
  const canEdit = usePerm("silos", "edit");
  return (
    <PageContainer title="مفروضات" extra={canEdit && <Button onClick={resetOver} disabled={!Object.keys(over).length}>بازگشت به پیش‌فرض</Button>}>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="با تغییر هر مقدار، همهٔ طرح‌ها فوراً دوباره ارزیابی می‌شوند. [م]=منبع دارد، [ف]=فرض." />
      <ProTable<(typeof rows)[number]> rowKey="key" search={false} options={false} pagination={false} dataSource={rows} headerTitle="پارامترهای مدل"
        toolBarRender={() => [<ExportButtons key="e" title="پارامترهای مدل" getData={() => ({ head: ["پارامتر", "منشأ", "پیش‌فرض", "مقدار فعلی", "توضیحات"], rows: rows.map((r) => [r.label, r.tag, r.def, over[r.key] ?? r.def, r.desc]) })} />]}
        columns={[
          { title: "پارامتر", dataIndex: "label" },
          { title: "منشأ", dataIndex: "tag", width: 70, render: (_, r) => <Tag color={r.tag === "م" ? "green" : "orange"}>{r.tag}</Tag> },
          { title: "پیش‌فرض", dataIndex: "def", render: (_, r) => fmt(r.def, 4) },
          { title: "مقدار", render: (_, r) => (
            <InputNumber disabled={!canEdit} value={over[r.key] ?? r.def} step={r.def < 1 ? 0.001 : 0.1} style={{ width: 130 }}
              status={over[r.key] !== undefined ? "warning" : undefined}
              onChange={(v) => v !== null && setOver(r.key, Number(v))} />) },
          { title: "توضیحات", dataIndex: "desc", width: 460, render: (_, r) => <span style={{ lineHeight: 1.9 }}>{r.desc}</span> },
        ]} />
      <ProTable rowKey="k" search={false} options={false} pagination={false} headerTitle="پارامترهای دسته‌ای (فقط نمایش)"
        toolBarRender={() => [<ExportButtons key="e" title="پارامترهای دسته‌ای" getData={() => ({ head: ["گروه", "نوع", "مقدار", "توضیحات"], rows: grouped.map((r: any) => [r.g, r.t, r.v, r.d]) })} />]} style={{ marginTop: 16 }}
        dataSource={grouped as any}
        columns={[{ title: "گروه", dataIndex: "g" }, { title: "نوع", dataIndex: "t" }, { title: "مقدار", dataIndex: "v", render: (_: any, r: any) => fmt(r.v, 3) }, { title: "توضیحات", dataIndex: "d", width: 460 }]} />
    </PageContainer>
  );
}
