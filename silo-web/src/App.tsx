import { Authenticated, Refine, CanAccess } from "@refinedev/core";
import routerProvider, { NavigateToResource, DocumentTitleHandler } from "@refinedev/react-router";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";
import { App as AntApp, ConfigProvider } from "antd";
import "./content.css";
import faIR from "antd/locale/fa_IR";
import { authProvider } from "./providers/auth-provider.ts";
import { accessControlProvider } from "./providers/access-control-provider.ts";
import { createStorageDataProvider } from "./providers/storage-data-provider.ts";
import { seedCounties, seedReports, seedSilos, seedUsers, seedWarehouses } from "./seed.ts";
import AppLayout from "./components/AppLayout.tsx";
import { About, Code, Formulas, Formulation, Guide, Intro } from "./pages/Static.tsx";
import Assumptions from "./pages/Assumptions.tsx";
import Inputs from "./pages/Inputs.tsx";
import Outputs from "./pages/Outputs.tsx";
import ChartsPage from "./pages/ChartsPage.tsx";
import Sensitivity from "./pages/Sensitivity.tsx";
import Network from "./pages/Network.tsx";
import Uncertainty from "./pages/Uncertainty.tsx";
import Scenarios from "./pages/Scenarios.tsx";
import Reports from "./pages/Reports.tsx";
import Login from "./pages/Login.tsx";

const dataProvider = createStorageDataProvider({
  counties: seedCounties as any, silos: seedSilos as any, warehouses: seedWarehouses as any, users: seedUsers as any, reports: seedReports as any,
});

const guard = (resource: string, el: JSX.Element) => (
  <CanAccess resource={resource} action="list" fallback={<Navigate to="/" replace />}>{el}</CanAccess>
);

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ConfigProvider direction="rtl" locale={faIR} theme={{ token: { fontFamily: "Vazirmatn, Tahoma, sans-serif", colorPrimary: "#1677ff" } }}>
        <AntApp>
          <Refine
            dataProvider={dataProvider}
            authProvider={authProvider}
            accessControlProvider={accessControlProvider}
            routerProvider={routerProvider}
            resources={[
              { name: "counties", list: "/inputs" },
              { name: "silos", list: "/inputs" },
              { name: "warehouses", list: "/inputs" },
              { name: "users", list: "/inputs" },
              { name: "reports", list: "/downloads" },
            ]}
            options={{ syncWithLocation: true, warnWhenUnsavedChanges: false, disableTelemetry: true }}
          >
            <Routes>
              <Route element={<Authenticated key="private" fallback={<Navigate to="/login" replace />}><AppLayout /></Authenticated>}>
                <Route index element={<Intro />} />
                <Route path="/formulas" element={<Formulas />} />
                <Route path="/assumptions" element={<Assumptions />} />
                <Route path="/inputs" element={guard("silos", <Inputs />)} />
                <Route path="/formulation" element={<Formulation />} />
                <Route path="/outputs" element={<Outputs />} />
                <Route path="/charts" element={<ChartsPage />} />
                <Route path="/sensitivity" element={<Sensitivity />} />
                <Route path="/network" element={<Network />} />
                <Route path="/uncertainty" element={<Uncertainty />} />
                <Route path="/scenarios" element={guard("optimize", <Scenarios />)} />
                <Route path="/downloads" element={guard("reports", <Reports />)} />
                <Route path="/guide" element={<Guide />} />
                <Route path="/code" element={<Code />} />
                <Route path="/about" element={<About />} />
              </Route>
              <Route element={<Authenticated key="public" fallback={<Outlet />}><NavigateToResource resource="reports" /></Authenticated>}>
                <Route path="/login" element={<Login />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <DocumentTitleHandler handler={() => "زنجیره سیلو"} />
          </Refine>
        </AntApp>
      </ConfigProvider>
    </BrowserRouter>
  );
}
