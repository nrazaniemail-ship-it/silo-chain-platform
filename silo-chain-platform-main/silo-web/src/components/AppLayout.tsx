import { Link, Outlet, useLocation } from "react-router";
import { useLogout } from "@refinedev/core";
import { ProLayout } from "@ant-design/pro-components";
import { Dropdown } from "antd";
import { ApartmentOutlined, BarChartOutlined, BranchesOutlined, CodeOutlined, DashboardOutlined, DatabaseOutlined, DownloadOutlined, ExperimentOutlined, FunctionOutlined, InfoCircleOutlined, LogoutOutlined, QuestionCircleOutlined, RadarChartOutlined, ReadOutlined, SlidersOutlined } from "@ant-design/icons";
import { can } from "../providers/access.ts";
import { readSession } from "../providers/auth-provider.ts";

const MENU = [
  { path: "/", name: "مقدمه", icon: <ReadOutlined />, res: "dashboard" },
  { path: "/formulas", name: "روابط و فرمول‌ها", icon: <FunctionOutlined />, res: "dashboard" },
  { path: "/assumptions", name: "مفروضات", icon: <SlidersOutlined />, res: "dashboard" },
  { path: "/inputs", name: "ورودی‌ها", icon: <DatabaseOutlined />, res: "silos" },
  { path: "/formulation", name: "فرمول‌بندی", icon: <ExperimentOutlined />, res: "dashboard" },
  { path: "/outputs", name: "خروجی‌ها", icon: <DashboardOutlined />, res: "dashboard" },
  { path: "/charts", name: "نمودارها", icon: <BarChartOutlined />, res: "dashboard" },
  { path: "/sensitivity", name: "تحلیل حساسیت", icon: <RadarChartOutlined />, res: "dashboard" },
  { path: "/uncertainty", name: "عدم‌قطعیت", icon: <RadarChartOutlined />, res: "dashboard" },
  { path: "/network", name: "شبکه زنجیره", icon: <ApartmentOutlined />, res: "dashboard" },
  { path: "/scenarios", name: "اهداف و سناریوها", icon: <BranchesOutlined />, res: "optimize" },
  { path: "/downloads", name: "دریافت خروجی", icon: <DownloadOutlined />, res: "reports" },
  { path: "/guide", name: "راهنما", icon: <QuestionCircleOutlined />, res: "dashboard" },
  { path: "/code", name: "کد برنامه", icon: <CodeOutlined />, res: "dashboard" },
  { path: "/about", name: "درباره برنامه", icon: <InfoCircleOutlined />, res: "dashboard" },
];
const ROLE_FA = { admin: "مدیر", analyst: "تحلیل‌گر", viewer: "بیننده" } as const;

export default function AppLayout() {
  const loc = useLocation();
  const { mutate: logout } = useLogout();
  const me = readSession();
  const routes = MENU.filter((m) => can(me?.role, m.res, "list")).map(({ path, name, icon }) => ({ path, name, icon }));
  return (
    <ProLayout
      title="زنجیره سیلو"
      logo={<BarChartOutlined style={{ fontSize: 26, color: "#1677ff" }} />}
      layout="mix"
      fixSiderbar
      location={{ pathname: loc.pathname }}
      route={{ path: "/", routes }}
      menuItemRender={(item, dom) => <Link to={item.path ?? "/"}>{dom}</Link>}
      avatarProps={{
        title: `${me?.name ?? ""} (${me ? ROLE_FA[me.role] : ""})`,
        size: "small",
        render: (_p, dom) => (
          <Dropdown menu={{ items: [{ key: "out", icon: <LogoutOutlined />, label: "خروج", onClick: () => logout() }] }}>{dom}</Dropdown>
        ),
      }}
    >
      <Outlet />
    </ProLayout>
  );
}
