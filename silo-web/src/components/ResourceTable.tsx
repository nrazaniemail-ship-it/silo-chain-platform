import { useRef, useState, type ReactNode } from "react";
import { useDataProvider } from "@refinedev/core";
import { ModalForm } from "@ant-design/pro-components";
import { ProTable, type ActionType, type ProColumns } from "@ant-design/pro-components";
import { Button, Popconfirm, Space, message } from "antd";
import { DeleteOutlined, DownloadOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { usePerm } from "./usePerm.ts";
import { toCsv } from "../engine/reportBuilder.ts";
import { saveText } from "./download.ts";
import { ExportButtons } from "./ExportButtons.tsx";

interface Props<T extends { id: number }> {
  resource: string;
  title: string;
  columns: ProColumns<T>[];
  formFields: ReactNode;
  newRecord?: Partial<T>;
  csvName?: string;
  /** پس از هر ایجاد/ویرایش/حذف (مثلاً برای بازسازی مدل) */
  onChange?: () => void;
}

/** الگوی Refine: منبع (resource) + dataProvider؛ و الگوی Ant Design Pro: ProTable + ModalForm */
export function ResourceTable<T extends { id: number }>({ resource, title, columns, formFields, newRecord, csvName, onChange }: Props<T>) {
  const dp = useDataProvider()();
  const ref = useRef<ActionType>();
  const [editing, setEditing] = useState<Partial<T> | null>(null);
  const canCreate = usePerm(resource, "create"), canEdit = usePerm(resource, "edit");
  const canDelete = usePerm(resource, "delete"), canExport = usePerm(resource, "export");
  const [msg, ctx] = message.useMessage();

  const cols: ProColumns<T>[] = [
    ...columns,
    {
      title: "عملیات", valueType: "option", width: 110,
      render: (_, r) => (
        <Space>
          {canEdit && <a onClick={() => setEditing(r)}><EditOutlined /></a>}
          {canDelete && (
            <Popconfirm title="حذف شود؟" okText="حذف" cancelText="انصراف"
              onConfirm={async () => { await dp.deleteOne({ resource, id: r.id }); msg.success("حذف شد"); ref.current?.reload(); onChange?.(); }}>
              <a style={{ color: "#cf1322" }}><DeleteOutlined /></a>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      {ctx}
      <ProTable<T>
        headerTitle={title}
        rowKey="id"
        actionRef={ref}
        columns={cols}
        search={{ labelWidth: "auto" }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        request={async (params, sort) => {
          const { current = 1, pageSize = 10, ...rest } = params as any;
          const filters = Object.entries(rest)
            .filter(([, v]) => v !== undefined && v !== "")
            .map(([field, value]) => ({ field, operator: typeof value === "string" ? "contains" : "eq", value }));
          const sorters = Object.entries(sort ?? {}).map(([field, o]) => ({ field, order: o === "descend" ? "desc" : "asc" }));
          const r = await dp.getList({ resource, pagination: { currentPage: current, pageSize, mode: "server" } as any, filters: filters as any, sorters: sorters as any });
          return { data: r.data as unknown as T[], total: r.total, success: true };
        }}
        toolBarRender={() => [
          canExport && (
            <ExportButtons key="e" title={title} getData={async () => {
              const r = await dp.getList({ resource, pagination: { mode: "off" } as any });
              const cs = columns.filter((c) => c.dataIndex && c.valueType !== "option");
              const label = (c: ProColumns<T>, v: unknown) => {
                const en = c.valueEnum as any;
                const e = en ? en[String(v)] : undefined;
                return e === undefined ? (v ?? "") : typeof e === "string" ? e : e.text;
              };
              return {
                head: cs.map((c) => String(c.title)),
                rows: (r.data as any[]).map((row) => cs.map((c) => label(c, row[c.dataIndex as string]) as string | number)),
              };
            }} />
          ),
          canExport && (
            <Button key="x" icon={<DownloadOutlined />} onClick={async () => {
              const r = await dp.getList({ resource, pagination: { mode: "off" } as any });
              saveText(`${csvName ?? resource}.csv`, toCsv(r.data as any), "text/csv;charset=utf-8");
            }}>CSV</Button>
          ),
          canCreate && (
            <Button key="n" type="primary" icon={<PlusOutlined />} onClick={() => setEditing(newRecord ?? {})}>افزودن</Button>
          ),
        ]}
      />
      <ModalForm<any>
        title={editing?.id ? "ویرایش" : "افزودن"}
        open={!!editing}
        width={520}
        modalProps={{ destroyOnClose: true, onCancel: () => setEditing(null) }}
        initialValues={editing ?? {}}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        onFinish={async (values) => {
          if (editing?.id) await dp.update({ resource, id: editing.id, variables: values });
          else await dp.create({ resource, variables: values });
          msg.success("ذخیره شد");
          setEditing(null);
          ref.current?.reload();
          onChange?.();
          return true;
        }}
      >
        {formFields}
      </ModalForm>
    </>
  );
}
