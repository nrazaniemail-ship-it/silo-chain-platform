import { PageContainer, ProFormDigit, ProFormSelect, ProFormText } from "@ant-design/pro-components";
import { ResourceTable } from "../components/ResourceTable.tsx";
import { refreshCounties } from "../engine/store.ts";
import { Tabs } from "antd";
import { fmt } from "../engine/service.ts";
import Silos from "./Silos.tsx";
import Warehouses from "./Warehouses.tsx";
import Users from "./Users.tsx";
import { usePerm } from "../components/usePerm.ts";

function Counties() {
  return (
    <ResourceTable<any>
      resource="counties" title="خرید و ظرفیت موجود هر شهرستان (تن)" csvName="counties" onChange={refreshCounties}
      newRecord={{ zone: "plain", supply: 0, conc: 0, metal: 0, semi: 0, uc: 0, lat: 31.5, lon: 49 }}
      columns={[
        { title: "شهرستان", dataIndex: "n" },
        { title: "منطقه", dataIndex: "zone", search: false, valueEnum: { south: "جنوب", plain: "دشت", mountain: "کوهستانی" } },
        { title: "خرید", dataIndex: "supply", search: false, sorter: true, render: (_, r) => fmt(r.supply) },
        { title: "سیلوی بتنی", dataIndex: "conc", search: false, render: (_, r) => fmt(r.conc) },
        { title: "فلزی", dataIndex: "metal", search: false, render: (_, r) => fmt(r.metal) },
        { title: "نیمه‌مکانیزه", dataIndex: "semi", search: false, render: (_, r) => fmt(r.semi) },
        { title: "در دست ساخت", dataIndex: "uc", search: false, render: (_, r) => fmt(r.uc) },
      ]}
      formFields={<>
        <ProFormText name="n" label="شهرستان" rules={[{ required: true }]} />
        <ProFormSelect name="zone" label="منطقهٔ اقلیمی" rules={[{ required: true }]} options={[{ value: "south", label: "جنوب (گرم و مرطوب)" }, { value: "plain", label: "دشت" }, { value: "mountain", label: "کوهستانی" }]} />
        <ProFormDigit name="supply" label="خرید (تن)" min={0} rules={[{ required: true }]} />
        <ProFormDigit name="conc" label="ظرفیت سیلوی بتنی موجود (تن)" min={0} />
        <ProFormDigit name="metal" label="ظرفیت سیلوی فلزی موجود (تن)" min={0} />
        <ProFormDigit name="semi" label="ظرفیت نیمه‌مکانیزه (تن)" min={0} />
        <ProFormDigit name="uc" label="در دست ساخت (تن)" min={0} />
        <ProFormDigit name="lat" label="عرض جغرافیایی" min={28} max={34} fieldProps={{ precision: 4 }} />
        <ProFormDigit name="lon" label="طول جغرافیایی" min={46} max={51} fieldProps={{ precision: 4 }} />
      </>}
    />
  );
}

export default function Inputs() {
  const canUsers = usePerm("users", "list");
  return (
    <PageContainer title="ورودی‌ها">
      <Tabs items={[
        { key: "c", label: "شهرستان‌ها", children: <Counties /> },
        { key: "s", label: "سیلوها", children: <Silos /> },
        { key: "w", label: "انبارها", children: <Warehouses /> },
        ...(canUsers ? [{ key: "u", label: "کاربران", children: <Users /> }] : []),
      ]} />
    </PageContainer>
  );
}
