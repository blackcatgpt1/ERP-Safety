import { useState } from "react";

import {
  Routes,
  Route,
  Navigate,
  NavLink,
  Link,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Building2,
  Users,
  UserRoundPlus,
  Handshake,
  Package,
  Truck,
  CalendarDays,
  ChartColumn,
  Settings,
  Search,
  RefreshCw,
  ArrowLeft,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  Bell,
  UserCircle,
} from "lucide-react";

import Overview from "./overview/Overview";
import "./CRM.css";

const modules = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "leads", label: "Leads", icon: UserRoundPlus },
  { id: "contacts", label: "Contacts", icon: Users },
  { id: "accounts", label: "Accounts", icon: Building2 },
  { id: "deals", label: "Deals", icon: Handshake },
  { id: "products", label: "Products", icon: Package },
  { id: "vendors", label: "Vendors", icon: Truck },
  { id: "activities", label: "Activities", icon: CalendarDays },
  { id: "reports", label: "Reports", icon: ChartColumn },
  { id: "settings", label: "Settings", icon: Settings },
];

function ModulePage({ module }) {
  const Icon = module.icon;

  return (
    <section className="crm-module-page">
      <div className="crm-module-heading">
        <h1>{module.label}</h1>
        <p>ระบบบริหารจัดการข้อมูล {module.label}</p>
      </div>

      <div className="crm-empty-state">
        <div className="crm-empty-icon">
          <Icon size={32} />
        </div>

        <h3>{module.label} Management</h3>

        <p>
          โมดูลนี้อยู่ระหว่างพัฒนาและเชื่อมต่อ PostgreSQL API
        </p>

        <span className="crm-development-badge">
          Under Development
        </span>
      </div>
    </section>
  );
}

export default function CRM() {
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const currentModule =
    modules.find(
      (module) =>
        location.pathname === `/sales/${module.id}`
    ) || modules[0];

  const filteredModules = modules.filter((module) =>
    module.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      className={`crm-application ${
        collapsed ? "crm-sidebar-collapsed" : ""
      }`}
    >
      {/* =========================
          CRM SIDEBAR
      ========================= */}

      <aside className="crm-app-sidebar">

        <div className="crm-app-brand">

          <div className="crm-app-logo">
            <Handshake size={25} />
          </div>

          <div className="crm-brand-text">
            <h2>Safety CRM</h2>
            <small>Customer Management</small>
          </div>

        </div>

        <button
          type="button"
          className="crm-collapse-button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "ขยาย Sidebar" : "ย่อ Sidebar"}
          aria-label={collapsed ? "ขยาย Sidebar" : "ย่อ Sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <PanelLeftOpen size={19} />
          ) : (
            <>
              <PanelLeftClose size={19} />
              <span>Collapse menu</span>
            </>
          )}
        </button>

        <div className="crm-sidebar-search">

          <Search size={17} />

          <input
            type="search"
            placeholder="ค้นหาเมนู..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>

        <div className="crm-menu-label">
          CRM WORKSPACE
        </div>

        <nav className="crm-app-menu">

          {filteredModules.map((module) => {
            const Icon = module.icon;

            return (
              <NavLink
                key={module.id}
                to={`/sales/${module.id}`}
                title={module.label}
                end
                className={({ isActive }) =>
                  `crm-app-link ${
                    isActive ? "active" : ""
                  }`
                }
              >

                <Icon size={19} />

                <span>{module.label}</span>

              </NavLink>
            );
          })}

          {filteredModules.length === 0 && (
            <p className="crm-no-menu">
              ไม่พบเมนู
            </p>
          )}

        </nav>

        <div className="crm-sidebar-footer">

          <Link
            to="/"
            className="crm-back-link"
            title="กลับ Safety ERP"
          >
            <ArrowLeft size={19} />
            <span>กลับ Safety ERP</span>
          </Link>

          <div className="crm-sidebar-version">
            Safety ERP CRM v1.0
          </div>

        </div>

      </aside>

      {/* =========================
          CRM WORKSPACE
      ========================= */}

      <div className="crm-app-workspace">

        {/* Topbar */}

        <header className="crm-app-topbar">

          <div className="crm-breadcrumb">

            <Link to="/">Safety ERP</Link>

            <ChevronRight size={15} />

            <Link to="/sales/overview">CRM</Link>

            <ChevronRight size={15} />

            <strong>{currentModule.label}</strong>

          </div>

          <div className="crm-topbar-actions">

            <span className="crm-environment">
              <span className="crm-status-dot" />
              Development
            </span>

            <button
              type="button"
              className="crm-icon-button"
              title="Refresh"
              aria-label="Refresh"
              onClick={() =>
                setRefreshKey((value) => value + 1)
              }
            >
              <RefreshCw size={18} />
            </button>

            <button
              type="button"
              className="crm-icon-button"
              title="Notifications - ยังไม่เปิดใช้งาน"
              aria-label="Notifications"
              disabled
            >
              <Bell size={19} />
            </button>

            <div className="crm-user-avatar" title="User">
              <UserCircle size={27} />
            </div>

          </div>

        </header>

        {/* Main Content */}

        <main
          className="crm-page crm-app-main"
          key={refreshKey}
        >

          <Routes>

            <Route
              path="/sales"
              element={
                <Navigate
                  to="/sales/overview"
                  replace
                />
              }
            />

            <Route
              path="/sales/overview"
              element={<Overview />}
            />

            {modules
              .filter((module) => module.id !== "overview")
              .map((module) => (
                <Route
                  key={module.id}
                  path={`/sales/${module.id}`}
                  element={
                    <ModulePage module={module} />
                  }
                />
              ))}

            <Route
              path="*"
              element={
                <Navigate
                  to="/sales/overview"
                  replace
                />
              }
            />

          </Routes>

        </main>

      </div>

    </div>
  );
}