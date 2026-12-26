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
} from "lucide-react";
import UserProfile from "../../components/profile/UserProfile";
import Overview from "./overview/Overview";
import Leads from "./leads/Leads";
import Contacts from "./contacts/Contacts";
import Accounts from "./accounts/Accounts";
import Deals from "./deals/Deals";
import "./CRM.css";

const groups = [
  {
    label: "WORKSPACE",
    items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "CUSTOMERS & SALES",
    items: [
      { id: "leads", label: "Leads", icon: UserRoundPlus },
      { id: "contacts", label: "Contacts", icon: Users },
      { id: "accounts", label: "Accounts", icon: Building2 },
      { id: "deals", label: "Deals", icon: Handshake },
      { id: "activities", label: "Activities", icon: CalendarDays },
    ],
  },
  {
    label: "INVENTORY",
    items: [
      { id: "products", label: "Products", icon: Package },
      { id: "vendors", label: "Vendors", icon: Truck },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { id: "reports", label: "Reports", icon: ChartColumn },
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];
const modules = groups.flatMap((group) => group.items);

function ModulePage({ module }) {
  const Icon = module.icon;
  return (
    <section className="crm-module-page">
      <div className="crm-module-heading">
        <h1>{module.label}</h1>
        <p>Manage your {module.label.toLowerCase()} workspace.</p>
      </div>
      <div className="crm-empty-state">
        <div className="crm-empty-icon">
          <Icon size={32} />
        </div>
        <h3>{module.label} Management</h3>
        <p>This module is not available yet.</p>
        <span className="crm-development-badge">Under Development</span>
      </div>
    </section>
  );
}

export default function CRM() {
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const current =
    modules.find((m) => location.pathname === `/sales/${m.id}`) || modules[0];
  const keyword = search.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (m) =>
          m.label.toLowerCase().includes(keyword) ||
          g.label.toLowerCase().includes(keyword),
      ),
    }))
    .filter((g) => g.items.length);
  return (
    <div
      className={`crm-application crm-modern ${collapsed ? "crm-sidebar-collapsed" : ""}`}
    >
      <aside className="crm-app-sidebar">
        <div className="crm-app-brand">
          <div className="crm-app-logo">
            <Handshake size={23} />
          </div>
          <div className="crm-brand-text">
            <h2>Safety CRM</h2>
            <small>Sales workspace</small>
          </div>
        </div>
        <button
          type="button"
          className="crm-collapse-button"
          onClick={() => {
            setCollapsed((v) => !v);
            setSearch("");
          }}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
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
            aria-label="Search menu"
            placeholder="Find a module..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <nav className="crm-app-menu" aria-label="CRM navigation">
          {filtered.map((group) => (
            <div className="crm-nav-group" key={group.label}>
              <div className="crm-menu-label">{group.label}</div>
              {group.items.map((module) => {
                const Icon = module.icon;
                return (
                  <NavLink
                    key={module.id}
                    to={`/sales/${module.id}`}
                    end
                    title={module.label}
                    aria-label={module.label}
                    className={({ isActive }) =>
                      `crm-app-link ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={19} />
                    <span>{module.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
          {!filtered.length && <p className="crm-no-menu">No modules found</p>}
        </nav>
        <div className="crm-sidebar-footer">
          <Link
            to="/"
            className="crm-back-link"
            title="Back to ERP"
            aria-label="Back to ERP"
          >
            <ArrowLeft size={19} />
            <span>Back to ERP</span>
          </Link>
          <div className="crm-sidebar-version">SAFETY ERP / CRM</div>
        </div>
      </aside>
      <div className="crm-app-workspace">
        <header className="crm-app-topbar">
          <div className="crm-breadcrumb">
            <Link to="/">Safety ERP</Link>
            <ChevronRight size={15} />
            <Link to="/sales/overview">CRM</Link>
            <ChevronRight size={15} />
            <strong>{current.label}</strong>
          </div>
          <div className="crm-topbar-actions">
            <button
              type="button"
              className="crm-icon-button"
              title="Refresh"
              aria-label="Refresh"
              onClick={() => setRefreshKey((v) => v + 1)}
            >
              <RefreshCw size={18} />
            </button>
            <UserProfile />
          </div>
        </header>
        <main className="crm-page crm-app-main" key={refreshKey}>
          
<Routes>
    <Route
        path="/sales"
        element={<Navigate to="/sales/overview" replace />}
    />

    <Route
        path="/sales/overview"
        element={<Overview />}
    />

    <Route
        path="/sales/leads"
        element={<Leads />}
    />

    <Route
        path="/sales/contacts"
        element={<Contacts />}
    />

    <Route
        path="/sales/accounts"
        element={<Accounts />}
    />

    <Route
        path="/sales/deals"
        element={<Deals />}
    />

    {modules
        .filter(m => ![
            "overview",
            "leads",
            "contacts",
            "accounts",
            "deals"
        ].includes(m.id))
        .map(m => (
            <Route
                key={m.id}
                path={`/sales/${m.id}`}
                element={<ModulePage module={m} />}
            />
        ))
    }

    <Route
        path="*"
        element={<Navigate to="/sales/overview" replace />}
    />
</Routes>

        </main>
      </div>
    </div>
  );
}
