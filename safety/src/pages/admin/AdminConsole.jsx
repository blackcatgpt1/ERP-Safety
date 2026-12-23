import { useState } from "react";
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
import Applications from "./applications/Applications";
import RolesPage from "./roles/Roles";
import PermissionsPage from "./permissions/Permissions";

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

function Overview({ onNavigate }) {
  const cards = [
    {
      name: "Total Users",
      value: "—",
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
      value: "—",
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
            <strong className="ac-pending">Not connected</strong>
          </div>

          <div className="ac-status-row">
            <span>User Management API</span>
            <strong className="ac-pending">Pending</strong>
          </div>

          <div className="ac-status-row">
            <span>Access Control</span>
            <strong className="ac-pending">Pending</strong>
          </div>
        </section>
      </div>
    </>
  );
}

export default function AdminConsole() {
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState("overview");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentPage = menus.find((menu) => menu.id === activePage);

  const filteredMenus = menus.filter((menu) =>
    menu.name.toLowerCase().includes(search.toLowerCase()),
  );

  function openPage(id) {
    setActivePage(id);
    setSidebarOpen(false);
    setSearch("");
  }

  return (
    <div className="ac-app">
      <aside className={`ac-sidebar ${sidebarOpen ? "ac-sidebar-open" : ""}`}>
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

          <div className="ac-topbar-title">Admin Console</div>

          <div className="ac-search">
            <Search size={18} />

            <input
              placeholder="Search settings..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="ac-top-actions">
            <button
              title="Notifications"
              onClick={() => alert("ยังไม่ได้เชื่อมระบบแจ้งเตือน")}
            >
              <Bell size={20} />
            </button>

            <div className="ac-profile">
              <div className="ac-avatar">A</div>

              <div>
                <strong>Administrator</strong>
                <small>Development Preview</small>
              </div>
            </div>
          </div>
        </header>

        <main className="ac-content">
          <div className="ac-dev-banner">
            Development Preview — ระบบยังไม่ได้ตรวจสอบ Authentication และสิทธิ์
            Admin จริง
          </div>

          {activePage === "overview" ? (
            <Overview onNavigate={openPage} />
          ) : activePage === "users" ? (
            <UsersPage />
          ) : activePage === "applications" ? (
            <Applications />
          ) : (
            <>
              <div className="ac-page-heading">
                <h1>{currentPage?.name}</h1>
                <p>Safety ERP Administration</p>
              </div>

              <div className="ac-panel ac-empty">
                <h3>{currentPage?.name} Management</h3>

                <p>หน้านี้อยู่ระหว่างเตรียมเชื่อมต่อ Backend API</p>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
