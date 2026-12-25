import { ProFormDigit, ProFormSelect, ProFormText } from "@ant-design/pro-components";
import { ResourceTable } from "../components/ResourceTable.tsx";
import type { Warehouse } from "../types.ts";
import { A, fmt } from "../engine/service.ts";

const counties = (A.data.counties as { n: string }[]).map((c) => ({ label: c.n, value: c.n }));
const kindEnum = { grain: "غله", flour: "آرد", mixed: "مختلط" };
const condEnum = { good: { text: "خوب", status: "Success" }, fair: { text: "متوسط", status: "Warning" }, poor: { text: "ضعیف", status: "Error" } };
const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));

export default function Warehouses() {
  return (
    <ResourceTable<Warehouse>
      resource="warehouses" title="انبارها" csvName="warehouses"
      newRecord={{ kind: "grain", condition: "good", capacity: 5000 }}
      columns={[
        { title: "نام", dataIndex: "name" },
        { title: "شهرستان", dataIndex: "county", valueType: "select", fieldProps: { options: counties, showSearch: true } },
        { title: "کاربری", dataIndex: "kind", valueEnum: kindEnum },
        { title: "ظرفیت (تن)", dataIndex: "capacity", sorter: true, search: false, render: (_, r) => fmt(r.capacity) },
        { title: "وضعیت فنی", dataIndex: "condition", valueEnum: condEnum },
        { title: "مالکیت", dataIndex: "owner", search: false },
      ]}
      formFields={<>
        <ProFormText name="name" label="نام" rules={[{ required: true }]} />
        <ProFormSelect name="county" label="شهرستان" options={counties} showSearch rules={[{ required: true }]} />
        <ProFormSelect name="kind" label="کاربری" options={opts(kindEnum)} />
        <ProFormDigit name="capacity" label="ظرفیت (تن)" min={100} fieldProps={{ step: 500 }} rules={[{ required: true }]} />
        <ProFormSelect name="condition" label="وضعیت فنی" options={[{ value: "good", label: "خوب" }, { value: "fair", label: "متوسط" }, { value: "poor", label: "ضعیف" }]} />
        <ProFormText name="owner" label="مالکیت" />
      </>}
    />
  );
}
