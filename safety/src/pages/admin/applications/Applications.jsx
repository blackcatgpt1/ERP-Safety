
import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Grid2X2,
  LayoutDashboard,
  Package,
  Calculator,
  ShoppingCart,
  Users,
  MessageSquare,
  Settings,
  ChevronRight,
  ArrowLeft,
  ShieldCheck,
  X,
  Building2,
  Boxes,
  FileText,
} from "lucide-react";

import "./Applications.css";

const applications = [
  {
    id: "dashboard",
    name: "Dashboard",
    description: "ภาพรวมและข้อมูลสำคัญขององค์กร",
    category: "Management",
    icon: LayoutDashboard,
    color: "#2563eb",
    path: "/",
    features: ["Business Overview", "Statistics", "Recent Activities"],
  },
  {
    id: "inventory",
    name: "Inventory",
    description: "จัดการสินค้า คลังสินค้า และสต็อก",
    category: "Operations",
    icon: Package,
    color: "#0d9488",
    path: "/inventory",
    features: ["Product Management", "Stock Control", "Stock Movement"],
  },
  {
    id: "accounting",
    name: "Accounting",
    description: "จัดการบัญชีและข้อมูลทางการเงิน",
    category: "Finance",
    icon: Calculator,
    color: "#7c3aed",
    path: "/accounting",
    features: ["Accounts", "Transactions", "Financial Reports"],
  },
  {
    id: "purchasing",
    name: "Purchasing",
    description: "จัดการคำขอซื้อและติดตามสถานะสินค้า",
    category: "Operations",
    icon: ShoppingCart,
    color: "#ea580c",
    path: "/purchasing",
    features: ["Purchase Requests", "Purchase Orders", "Shipment Tracking"],
  },
  {
    id: "crm",
    name: "CRM",
    description: "จัดการลูกค้าและโอกาสทางการขาย",
    category: "Management",
    icon: Users,
    color: "#0891b2",
    path: "/crm",
    features: ["Contacts", "Accounts", "Deals"],
  },
  {
    id: "communication",
    name: "Communication",
    description: "ระบบสื่อสารภายในองค์กร",
    category: "Collaboration",
    icon: MessageSquare,
    color: "#db2777",
    path: "/communication",
    features: ["Direct Messages", "Group Channels", "File Sharing"],
  },
];

const categories = [
  "All Applications",
  "Management",
  "Operations",
  "Finance",
  "Collaboration",
];

export default function Applications() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Applications");
  const [selectedApp, setSelectedApp] = useState(null);

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch =
        app.name.toLowerCase().includes(search.toLowerCase()) ||
        app.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All Applications" ||
        app.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  return (
    <div className="app-directory">

      {!selectedApp ? (
        <>
          <div className="app-page-header">
            <div>
              <h1>Applications</h1>
              <p>
                Manage applications and control access
                across your organization.
              </p>
            </div>

            <button
              className="app-add-button"
              onClick={() =>
                alert("ระบบเพิ่ม Application จะเชื่อมต่อในขั้นถัดไป")
              }
            >
              <Plus size={18} />
              Add Application
            </button>
          </div>

          <div className="app-summary">
            <div className="app-summary-icon">
              <Grid2X2 size={23} />
            </div>
            <div>
              <strong>{applications.length} Applications</strong>
              <span>Application directory</span>
            </div>
          </div>

          <div className="app-toolbar">
            <div className="app-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search applications..."
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="app-categories">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  category === item ? "active" : ""
                }
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="app-section-heading">
            <div>
              <h2>All Applications</h2>
              <p>
                Applications available in Safety ERP
              </p>
            </div>

            <span>{filteredApps.length} apps</span>
          </div>

          <div className="app-grid">
            {filteredApps.map((app) => {
              const Icon = app.icon;

              return (
                <button
                  key={app.id}
                  className="app-card"
                  onClick={() => setSelectedApp(app)}
                >
                  <div className="app-card-top">
                    <div
                      className="app-icon"
                      style={{
                        background: `${app.color}15`,
                        color: app.color,
                      }}
                    >
                      <Icon size={27} />
                    </div>

                    <span className="app-card-menu">
                      <ChevronRight size={19} />
                    </span>
                  </div>

                  <div className="app-card-content">
                    <h3>{app.name}</h3>
                    <p>{app.description}</p>
                  </div>

                  <div className="app-card-footer">
                    <span>{app.category}</span>
                    <span>Manage <ChevronRight size={14} /></span>
                  </div>
                </button>
              );
            })}
          </div>

          {filteredApps.length === 0 && (
            <div className="app-empty">
              <Search size={32} />
              <h3>No applications found</h3>
              <p>Try another search or category.</p>
            </div>
          )}
        </>
      ) : (
        <div className="app-detail-page">

          <button
            className="app-back-button"
            onClick={() => setSelectedApp(null)}
          >
            <ArrowLeft size={18} />
            Back to Applications
          </button>

          <div className="app-detail-header">
            <div
              className="app-icon app-icon-large"
              style={{
                background: `${selectedApp.color}15`,
                color: selectedApp.color,
              }}
            >
              {(() => {
                const Icon = selectedApp.icon;
                return <Icon size={34} />;
              })()}
            </div>

            <div>
              <h1>{selectedApp.name}</h1>
              <p>{selectedApp.description}</p>
              <span>{selectedApp.category}</span>
            </div>
          </div>

          <div className="app-detail-grid">

            <section className="app-detail-panel">
              <h3>Application Information</h3>

              <div className="app-info-row">
                <span>Application Name</span>
                <strong>{selectedApp.name}</strong>
              </div>

              <div className="app-info-row">
                <span>Application ID</span>
                <strong>{selectedApp.id}</strong>
              </div>

              <div className="app-info-row">
                <span>Category</span>
                <strong>{selectedApp.category}</strong>
              </div>

              <div className="app-info-row">
                <span>Application Path</span>
                <strong>{selectedApp.path}</strong>
              </div>
            </section>

            <section className="app-detail-panel">
              <h3>Application Modules</h3>

              {selectedApp.features.map((feature) => (
                <div
                  className="app-feature-row"
                  key={feature}
                >
                  <FileText size={17} />
                  {feature}
                </div>
              ))}
            </section>

            <section className="app-detail-panel app-access-panel">
              <div className="app-access-heading">
                <div>
                  <h3>Access Management</h3>
                  <p>
                    Manage application access by user and role.
                  </p>
                </div>
                <ShieldCheck size={23} />
              </div>

              <div className="app-access-notice">
                <ShieldCheck size={20} />
                <div>
                  <strong>Access Control</strong>
                  <p>
                    Role and user assignments will be connected
                    to the PostgreSQL access control API.
                  </p>
                </div>
              </div>

              <button
                className="app-access-button"
                disabled
              >
                Manage Access
              </button>
            </section>

          </div>
        </div>
      )}
    </div>
  );
}
