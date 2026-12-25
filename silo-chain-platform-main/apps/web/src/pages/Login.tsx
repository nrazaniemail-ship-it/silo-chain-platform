import { useState } from "react";
import { useLogin } from "@refinedev/core";
import { LoginForm, ProFormText } from "@ant-design/pro-components";
import { Alert } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";

export default function Login() {
  const login = useLogin();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div style={{ minHeight: "100%", background: "#f0f2f5", paddingTop: 80 }}>
      <LoginForm
        title="زنجیره سیلو"
        subTitle="سامانهٔ مکان‌یابی و امکان‌سنجی سیلو — استان خوزستان"
        onFinish={async (v: any) => {
          setErr(null);
          const r: any = await login.mutateAsync({ email: v.email, password: v.password });
          if (r && r.success === false) setErr(r.error?.message ?? "ورود ناموفق");
          return true;
        }}
      >
        {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 16 }} />}
        <ProFormText name="email" initialValue="admin@silo.local" fieldProps={{ size: "large", prefix: <UserOutlined />, style: { direction: "ltr" } }} placeholder="ایمیل" rules={[{ required: true }]} />
        <ProFormText.Password name="password" initialValue="admin123" fieldProps={{ size: "large", prefix: <LockOutlined />, style: { direction: "ltr" } }} placeholder="گذرواژه" rules={[{ required: true }]} />
        <Alert type="info" style={{ marginBottom: 16 }} message="نقش‌های آزمایشی: admin@silo.local / admin123 · analyst@silo.local / analyst123 · viewer@silo.local / viewer123" />
      </LoginForm>
    </div>
  );
}
