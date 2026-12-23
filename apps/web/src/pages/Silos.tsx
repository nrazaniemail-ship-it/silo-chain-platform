import { ProFormDigit, ProFormSelect, ProFormText, ProFormTextArea } from "@ant-design/pro-components";
import { ResourceTable } from "../components/ResourceTable.tsx";
import type { Silo } from "../types.ts";
import { A, fmt } from "../engine/service.ts";

const counties = (A.data.counties as { n: string }[]).map((c) => ({ label: c.n, value: c.n }));
const typeEnum = { concrete: "بتنی", metal: "فلزی", semi: "نیمه‌صنعتی" };
const statusEnum = { existing: { text: "موجود", status: "Success" }, candidate: { text: "کاندید", status: "Default" }, selected: { text: "منتخب", status: "Processing" } };

export default function Silos() {
  return (
    <ResourceTable<Silo>
      resource="silos" title="اطلاعات سیلوها" csvName="silos"
      newRecord={{ type: "concrete", status: "candidate", capacity: 20000 }}
      columns={[
        { title: "نام", dataIndex: "name", ellipsis: true },
        { title: "شهرستان", dataIndex: "county", valueType: "select", fieldProps: { options: counties, showSearch: true } },
        { title: "نوع", dataIndex: "type", valueEnum: typeEnum },
        { title: "ظرفیت (تن)", dataIndex: "capacity", sorter: true, search: false, render: (_, r) => fmt(r.capacity) },
        { title: "وضعیت", dataIndex: "status", valueEnum: statusEnum },
        { title: "عرض", dataIndex: "lat", search: false, responsive: ["lg"], render: (_, r) => r.lat?.toFixed(3) },
        { title: "طول", dataIndex: "lon", search: false, responsive: ["lg"], render: (_, r) => r.lon?.toFixed(3) },
      ]}
      formFields={<>
        <ProFormText name="name" label="نام" rules={[{ required: true }]} />
        <ProFormSelect name="county" label="شهرستان" options={counties} showSearch rules={[{ required: true }]} />
        <ProFormSelect name="type" label="نوع" options={Object.entries(typeEnum).map(([value, label]) => ({ value, label }))} rules={[{ required: true }]} />
        <ProFormDigit name="capacity" label="ظرفیت (تن)" min={1000} fieldProps={{ step: 1000 }} rules={[{ required: true }]} />
        <ProFormSelect name="status" label="وضعیت" options={[{ value: "existing", label: "موجود" }, { value: "candidate", label: "کاندید" }, { value: "selected", label: "منتخب" }]} />
        <ProFormDigit name="lat" label="عرض جغرافیایی" min={28} max={34} fieldProps={{ precision: 4 }} />
        <ProFormDigit name="lon" label="طول جغرافیایی" min={46} max={51} fieldProps={{ precision: 4 }} />
        <ProFormTextArea name="note" label="توضیح" />
      </>}
    />
  );
}
