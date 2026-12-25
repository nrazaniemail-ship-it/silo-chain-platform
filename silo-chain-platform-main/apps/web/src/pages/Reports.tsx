import { useState } from "react";
import { useDataProvider } from "@refinedev/core";
import { ProTable, PageContainer, type ActionType } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Space, message } from "antd";
import { DownloadOutlined, FileAddOutlined } from "@ant-design/icons";
import { useRef } from "react";
import { ExportButtons } from "../components/ExportButtons.tsx";
import { usePerm } from "../components/usePerm.ts";
import { inventoryReport, toCsv } from "../engine/reportBuilder.ts";
import { saveText } from "../components/download.ts";
import { fmt, makeModel, refPlans, bn } from "../engine/service.ts";
import { readSession } from "../providers/auth-provider.ts";
import type { Report } from "../types.ts";

const kindEnum = { plan: "طرح", scenario: "سناریو", inventory: "موجودی" };

export default function Reports() {
  const dp = useDataProvider()();
  const ref = useRef<ActionType>();
  const canCreate = usePerm("reports", "create"), canExport = usePerm("reports", "export"), canDelete = usePerm("reports", "delete");
  const [open, setOpen] = useState<Report | null>(null);
  const [msg, ctx] = message.useMessage();
  const author = readSession()?.name ?? "—";
  const today = () => new Date().toISOString().slice(0, 10);

  async function genInventory() {
    const s = await dp.getList({ resource: "silos", pagination: { mode: "off" } as any });
    const w = await dp.getList({ resource: "warehouses", pagination: { mode: "off" } as any });
    await dp.create({ resource: "reports", variables: inventoryReport(s.data as any, w.data as any, author) });
    msg.success("گزارش موجودی ساخته شد"); ref.current?.reload();
  }
  async function genPlans() {
    const model = makeModel();
    const plans = refPlans(model);
    await dp.create({
      resource: "reports",
      variables: {
        title: "مقایسهٔ طرح‌های مرجع", kind: "plan", createdAt: today(), author,
        summary: { "تعداد طرح": plans.length, "کمترین هزینه (میلیارد تومان)": Math.round(bn(Math.min(...plans.map((p) => p.m.cost)))) },
        rows: plans.map((p) => ({
          "طرح": p.label, "هزینه (میلیارد تومان)": Math.round(bn(p.m.cost)), "ضایعات (t)": Math.round(p.m.loss),
          "CO₂ (t)": Math.round(p.m.co2), "NPV (میلیارد تومان)": Math.round(bn(p.npv)), "سرمایه (میلیارد تومان)": Math.round(bn(p.capex)),
        })),
      },
    });
    msg.success("گزارش طرح‌ها ساخته شد"); ref.current?.reload();
  }

  return (
    <PageContainer title="دریافت خروجی">
      {ctx}
      <ProTable<Report>
        rowKey="id" actionRef={ref} search={false} pagination={{ pageSize: 10 }}
        toolBarRender={() => canCreate ? [
          <ExportButtons key="e" title="فهرست گزارش‌ها" getData={async () => {
            const r = await dp.getList({ resource: "reports", pagination: { mode: "off" } as any });
            return { head: ["عنوان", "نوع", "تاریخ", "تهیه‌کننده"], rows: (r.data as any[]).map((x) => [x.title, (kindEnum as any)[x.kind], x.createdAt, x.author]) };
          }} />,
          <Button key="a" icon={<FileAddOutlined />} onClick={genInventory}>گزارش موجودی</Button>,
          <Button key="b" type="primary" icon={<FileAddOutlined />} onClick={genPlans}>گزارش طرح‌ها</Button>,
        ] : []}
        request={async (params) => {
          const { current = 1, pageSize = 10 } = params as any;
          const r = await dp.getList({ resource: "reports", pagination: { currentPage: current, pageSize, mode: "server" } as any, sorters: [{ field: "id", order: "desc" }] as any });
          return { data: r.data as any, total: r.total, success: true };
        }}
        columns={[
          { title: "عنوان", dataIndex: "title" },
          { title: "نوع", dataIndex: "kind", valueEnum: kindEnum },
          { title: "تاریخ", dataIndex: "createdAt" },
          { title: "تهیه‌کننده", dataIndex: "author" },
          { title: "عملیات", valueType: "option", render: (_, r) => (
            <Space>
              <a onClick={() => setOpen(r)}>مشاهده</a>
              {canExport && <a onClick={() => saveText(`${r.title}.csv`, toCsv(r.rows), "text/csv;charset=utf-8")}><DownloadOutlined /> CSV</a>}
              {canDelete && <a style={{ color: "#cf1322" }} onClick={async () => { await dp.deleteOne({ resource: "reports", id: r.id }); ref.current?.reload(); }}>حذف</a>}
            </Space>) },
        ]}
      />
      <Drawer open={!!open} onClose={() => setOpen(null)} width={720} title={open?.title}>
        {open && <>
          <Descriptions bordered size="small" column={1} style={{ marginBottom: 16 }}>
            {Object.entries(open.summary).map(([k, v]) => <Descriptions.Item key={k} label={k}>{typeof v === "number" ? fmt(v) : v}</Descriptions.Item>)}
          </Descriptions>
          <ProTable search={false} options={false} pagination={{ pageSize: 8 }} rowKey={(_, i) => String(i)} dataSource={open.rows}
            toolBarRender={() => [<ExportButtons key="e" title={open.title} getData={() => { const h = Object.keys(open.rows[0] ?? {}); return { head: h, rows: open.rows.map((r) => h.map((k) => r[k])) }; }} />]}
            columns={Object.keys(open.rows[0] ?? {}).map((k) => ({ title: k, dataIndex: k }))} />
        </>}
      </Drawer>
    </PageContainer>
  );
}
