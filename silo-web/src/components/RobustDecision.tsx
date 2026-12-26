import { useState } from "react";
import { ProCard, ProTable } from "@ant-design/pro-components";
import { Alert, Button, InputNumber, Slider, Space, Tag, Typography } from "antd";
import { A, baseData, bn, fmt } from "../engine/service.ts";
import { robustEval } from "../engine/robust.ts";
import { ExportButtons } from "./ExportButtons.tsx";

export function RobustDecision({ over }: { over: Record<string, number> }) {
  const [q, setQ] = useState<number>(Math.round(A.robust.p_done * 100));
  const [pur, setPur] = useState<[number, number][]>((A.robust.purchases as [number, number][]).map(([t, p]) => [t, Math.round(p * 100)]));
  const [res, setRes] = useState<any>(null);
  const run = () => setRes(robustEval(baseData(), A.robust.candidates, over, pur, q / 100));
  const best = res?.bestExpected;
  return (
    <ProCard bordered title="تصمیم زیر عدم‌قطعیت (خرید سالانه و تکمیل ظرفیت در دست احداث)" style={{ marginTop: 12 }}>
      <Typography.Paragraph type="secondary">سیلوها پیش از معلوم‌شدن این دو ساخته می‌شوند. احتمال‌ها فرضی‌اند [ف]؛ «تکمیل‌نشدن» یعنی ظرفیت در دست احداث در کل افق در دسترس نیست.</Typography.Paragraph>
      <div>احتمال تکمیل ظرفیت در دست احداث: <b>{fmt(q)}٪</b></div>
      <Slider min={0} max={100} step={5} value={q} onChange={(v) => { setQ(v); setRes(null); }} />
      <Space wrap>
        {pur.map(([t, p], i) => (
          <span key={t}>{fmt(t / 1e6, 2)} م.تن: <InputNumber size="small" min={0} max={100} value={p} addonAfter="٪" style={{ width: 90 }}
            onChange={(v) => { setPur(pur.map((x, j) => (j === i ? [x[0], v ?? 0] : x))); setRes(null); }} /></span>
        ))}
        <Button type="primary" onClick={run}>محاسبهٔ تصمیم</Button>
      </Space>
      {res && (
        <>
          <Alert style={{ marginTop: 12 }} type={best.nBuild ? "success" : "warning"} showIcon
            message={best.nBuild ? `کمترین هزینهٔ مورد انتظار: ساخت ${fmt(best.nBuild)} سیلو (${best.label})، سرمایه ${fmt(bn(best.capex))} میلیارد تومان، NPV مورد انتظار ${fmt(bn(best.enpv))} میلیارد تومان.` : "کمترین هزینهٔ مورد انتظار: سیلوی جدید ساخته نشود."}
            description={`محتاطانه‌ترین (کمترین بیشینهٔ پشیمانی): ${res.minRegret.nBuild ? `ساخت ${fmt(res.minRegret.nBuild)} سیلو` : "نساختن"}.`} />
          <ProTable rowKey="label" search={false} options={false} pagination={{ pageSize: 8 }} size="small" dataSource={[...res.rows].sort((a: any, b: any) => a.cost - b.cost)}
            toolBarRender={() => [<ExportButtons key="e" title="تصمیم زیر عدم‌قطعیت" getData={() => ({
              head: ["طرح نامزد", "سیلو", "هزینهٔ مورد انتظار (میلیارد/سال)", "NPV مورد انتظار", "بدترین NPV", "بیشینهٔ پشیمانی", "احتمال NPV منفی (٪)"],
              rows: res.rows.map((r: any) => [r.label, r.nBuild, Math.round(bn(r.cost)), Math.round(bn(r.enpv)), Math.round(bn(r.worst)), Math.round(bn(r.regret)), Math.round(r.pNeg * 100)]) })} />]}
            columns={[
              { title: "طرح نامزد", render: (_: any, r: any) => <>{r.label} {r.label === best.label && <Tag color="green">برگزیده</Tag>}</> },
              { title: "سیلو", render: (_: any, r: any) => fmt(r.nBuild) },
              { title: "هزینهٔ مورد انتظار (میلیارد/سال)", render: (_: any, r: any) => fmt(bn(r.cost)) },
              { title: "NPV مورد انتظار", render: (_: any, r: any) => fmt(bn(r.enpv)) },
              { title: "بدترین NPV", render: (_: any, r: any) => fmt(bn(r.worst)) },
              { title: "بیشینهٔ پشیمانی", render: (_: any, r: any) => fmt(bn(r.regret)) },
              { title: "احتمال NPV منفی", render: (_: any, r: any) => `${fmt(r.pNeg * 100)}٪` },
            ]} />
        </>
      )}
    </ProCard>
  );
}
