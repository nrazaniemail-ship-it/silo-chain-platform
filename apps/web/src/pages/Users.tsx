import { ProFormSelect, ProFormSwitch, ProFormText } from "@ant-design/pro-components";
import { ResourceTable } from "../components/ResourceTable.tsx";
import type { AppUser } from "../types.ts";

const roleEnum = { admin: "مدیر", analyst: "تحلیل‌گر", viewer: "بیننده" };

export default function Users() {
  return (
    <ResourceTable<AppUser>
      resource="users" title="مدیریت کاربران" csvName="users"
      newRecord={{ role: "viewer", active: true, createdAt: new Date().toISOString().slice(0, 10) }}
      columns={[
        { title: "نام", dataIndex: "name" },
        { title: "ایمیل", dataIndex: "email" },
        { title: "نقش", dataIndex: "role", valueEnum: roleEnum },
        { title: "فعال", dataIndex: "active", search: false, valueEnum: { true: { text: "فعال", status: "Success" }, false: { text: "غیرفعال", status: "Default" } }, render: (_, r) => (r.active ? "فعال" : "غیرفعال") },
        { title: "تاریخ ایجاد", dataIndex: "createdAt", search: false },
      ]}
      formFields={<>
        <ProFormText name="createdAt" hidden />
        <ProFormText name="name" label="نام" rules={[{ required: true }]} />
        <ProFormText name="email" label="ایمیل" rules={[{ required: true, type: "email" }]} />
        <ProFormText.Password name="password" label="گذرواژه" rules={[{ required: true, min: 6 }]} />
        <ProFormSelect name="role" label="نقش" options={Object.entries(roleEnum).map(([value, label]) => ({ value, label }))} rules={[{ required: true }]} />
        <ProFormSwitch name="active" label="فعال" />
      </>}
    />
  );
}
