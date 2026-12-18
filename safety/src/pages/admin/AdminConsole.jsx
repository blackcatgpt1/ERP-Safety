import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { API_BASE } from "../../config/api";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UsersRound,
  Building2,
  LayoutGrid,
  ShieldCheck,
  KeyRound,
  Lock,
  Building,
  Plug,
  ClipboardList,
  Settings,
  ArrowLeft,
  Search,
  Bell,
  Menu,
  X,
} from "lucide-react";

import "./AdminConsole.css";
import UsersPage from "./users/Users";

const menus = [
  { id: "overview", name: "Overview", icon: LayoutDashboard },
  { id: "users", name: "Users", icon: Users },
  { id: "groups", name: "Groups", icon: UsersRound },
  { id: "departments", name: "Departments", icon: Building2 },
  { id: "applications", name: "Applications", icon: LayoutGrid },
  { id: "roles", name: "Roles", icon: ShieldCheck },
  { id: "permissions", name: "Permissions", icon: KeyRound },
  { id: "security", name: "Security", icon: Lock },
  { id: "organization", name: "Organization", icon: Building },
  { id: "integrations", name: "Integrations", icon: Plug },
  { id: "audit", name: "Audit Logs", icon: ClipboardList },
  { id: "settings", name: "Settings", icon: Settings },
];

function Overview({ onNavigate, summary }) {
  const ready = !summary.loading && !summary.error;
  const cards = [
    {
      name: "Total Users",
      value: summary.stats?.total ?? "-",
      icon: Users,
      color: "#2563eb",
      target: "users",
    },
    {
      name: "Groups",
      value: "—",
      icon: UsersRound,
      color: "#16a34a",
      target: "groups",
    },
    {
      name: "Applications",
      value: "—",
      icon: LayoutGrid,
      color: "#7c3aed",
      target: "applications",
    },
    {
      name: "Roles",
      value: summary.roles?.length ?? "-",
      icon: ShieldCheck,
      color: "#ea580c",
      target: "roles",
    },
  ];

  return (
    <>
      <div className="ac-page-heading">
        <h1>Overview</h1>
        <p>ภาพรวมการบริหารจัดการ Safety ERP</p>
      </div>

      {summary.error && <p role="alert">{summary.error}</p>}
<div className="ac-stats-grid">
        {cards.map(({ name, value, icon: Icon, color, target }) => (
          <button
            className="ac-stat-card"
            key={name}
            onClick={() => onNavigate(target)}
          >
            <div
              className="ac-stat-icon"
              style={{ background: `${color}15`, color }}
            >
              <Icon size={24} />
            </div>

            <span>{name}</span>
            <h2>{value}</h2>
            <small>View details →</small>
          </button>
        ))}
      </div>

      <div className="ac-dashboard-grid">
        <section className="ac-panel">
          <h3>Quick Actions</h3>
          <p>จัดการระบบและผู้ใช้งาน</p>

          <div className="ac-quick-grid">
            <button onClick={() => onNavigate("users")}>
              <Users size={23} />
              Manage Users
            </button>

            <button onClick={() => onNavigate("applications")}>
              <LayoutGrid size={23} />
              Manage Applications
            </button>

            <button onClick={() => onNavigate("roles")}>
              <ShieldCheck size={23} />
              Manage Roles
            </button>

            <button onClick={() => onNavigate("security")}>
              <Lock size={23} />
              Security Settings
            </button>
          </div>
        </section>

        <section className="ac-panel">
          <h3>System Status</h3>

          <div className="ac-status-row">
            <span>Admin Console</span>
            <strong className="ac-success">Available</strong>
          </div>

          <div className="ac-status-row">
            <span>Authentication</span>
            <strong className={ready ? "ac-success" : "ac-pending"}>{ready ? "Verified" : "Checking / unavailable"}</strong>
          </div>

          <div className="ac-status-row">
            <span>User Management API</span>
            <strong className={ready ? "ac-success" : "ac-pending"}>{ready ? "Connected" : "Checking / unavailable"}</strong>
          </div>

          <div className="ac-status-row">
            <span>Access Control</span>
            <strong className={ready ? "ac-success" : "ac-pending"}>{ready ? "Super Admin verified" : "Not verified"}</strong>
          </div>
        </section>
      </div>
    </>
  );
}

export default function AdminConsole() {
  const navigate = useNavigate();
  const { user, isSuperAdmin, loading } = useAuth();

  const [summary, setSummary] = useState({
    loading: true,
    error: "",
    stats: null,
    roles: null
  });

  useEffect(() => {
    if (loading || !isSuperAdmin) return;

    const controller = new AbortController();

    async function api(endpoint) {
      const response = await fetch(API_BASE + endpoint, {
        credentials: "include",
        cache: "no-store",
        signal: controller.signal
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load admin data");
      }

      return result.data;
    }

    setSummary({
      loading: true, error: "", stats: null, roles: null
    });

    Promise.all([
      api("/admin/users/stats"),
      api("/admin/roles")
    ])
    .then(([stats, roles]) => {
      if (!controller.signal.aborted) {
        setSummary({
          loading: false, error: "", stats, roles
        });
      }
    })
    .catch(error => {
      if (!controller.signal.aborted) {
        setSummary({
          loading: false,
          error: error.message,
          stats: null,
          roles: null
        });
      }
    });

    return () => controller.abort();
  }, [loading, isSuperAdmin, user?.id]);

  const [activePage, setActivePage] = useState("overview");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentPage = menus.find(
    (menu) => menu.id === activePage
  );

  const filteredMenus = menus.filter((menu) =>
    menu.name.toLowerCase().includes(search.toLowerCase())
  );

  function openPage(id) {
    setActivePage(id);
    setSidebarOpen(false);
    setSearch("");
  }

  if (loading) {
    return <div className="ac-panel">Checking session...</div>;
  }

  if (!isSuperAdmin) {
    return (
      <div className="ac-panel">
        <h2>Access denied</h2>
        <p>Super Admin access required.</p>
        <button onClick={() => navigate("/")}>Back to ERP</button>
      </div>
    );
  }

  return (
    <div className="ac-app">

      <aside
        className={`ac-sidebar ${
          sidebarOpen ? "ac-sidebar-open" : ""
        }`}
      >
        <div className="ac-brand">
          <div className="ac-brand-icon">
            <ShieldCheck size={25} />
          </div>

          <div>
            <strong>Safety ERP</strong>
            <small>Admin Console</small>
          </div>
        </div>

        <div className="ac-menu-label">MANAGEMENT</div>

        <nav className="ac-navigation">
          {filteredMenus.map(({ id, name, icon: Icon }) => (
            <button
              key={id}
              className={activePage === id ? "active" : ""}
              onClick={() => openPage(id)}
            >
              <Icon size={19} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="ac-sidebar-footer">
          <button onClick={() => navigate("/")}>
            <ArrowLeft size={18} />
            Back to ERP
          </button>
        </div>
      </aside>

      <div className="ac-workspace">

        <header className="ac-topbar">

          <button
            className="ac-mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="เปิดเมนู"
          >
            {sidebarOpen ? <X /> : <Menu />}
          </button>

          <div className="ac-topbar-title">
            Admin Console
          </div>

          <div className="ac-search">
            <Search size={18} />

            <input
              placeholder="Search settings..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <div className="ac-top-actions">

            <button
              title="Notifications"
              onClick={() =>
                alert("ยังไม่ได้เชื่อมระบบแจ้งเตือน")
              }
            >
              <Bell size={20} />
            </button>

            <div className="ac-profile">
              <div className="ac-avatar">A</div>

              <div>
                <strong>{[user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Super Admin"}</strong>
<small>Super Admin</small>
              </div>
            </div>

          </div>
        </header>

        <main className="ac-content">

          <div className="ac-dev-banner">Some administration modules are not connected yet.</div>

          {activePage === "overview" ? (

  <Overview onNavigate={openPage} summary={summary} />

) : activePage === "users" ? (

  <UsersPage />

) : activePage === "roles" ? (
  <section className="ac-panel">
    <h2>Roles</h2>

    {summary.loading ? <p>Loading roles...</p> : summary.error ? (
      <p role="alert">{summary.error}</p>
    ) : (
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%" }}>
          <thead>
            <tr>
              <th>Role</th>
              <th>Code</th>
              <th>Users</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(summary.roles || []).map(role => (
              <tr key={role.id}>
                <td>{role.role_name}</td>
                <td>{role.role_code}</td>
                <td>{role.user_count}</td>
                <td>{role.is_active ? "Active" : "Inactive"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
) : (

  <>
    <div className="ac-page-heading">
      <h1>{currentPage?.name}</h1>
      <p>Safety ERP Administration</p>
    </div>

    <div className="ac-panel ac-empty">
      <h3>{currentPage?.name} Management</h3>

      <p>
        หน้านี้อยู่ระหว่างเตรียมเชื่อมต่อ Backend API
      </p>
    </div>
  </>

)}

        </main>
      </div>
    </div>
  );
}