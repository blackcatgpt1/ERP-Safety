import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Package,
  Warehouse,
  Wallet,
  Users,
  ShoppingCart,
  Truck,
  Mail,
  MessageSquare,
  ShieldCheck,
  ChartColumn,
  Settings,
} from "lucide-react";

// =========================================
// AUTHENTICATION
// =========================================

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import { AuthProvider, useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { AvatarProvider } from "./contexts/AvatarContext";

// =========================================
// COMPONENTS
// =========================================

import AppLoading from "./components/loading/AppLoading";
import UserProfile from "./components/profile/UserProfile";
import ChatNotifications from "./components/ChatNotifications";
import {
  ChatUnreadProvider,
  useChatUnread,
  UnreadBadge,
} from "./contexts/ChatUnreadContext";

// =========================================
// APPLICATION PAGES
// =========================================

import InventoryPage from "./pages/inventory/Inventory";
import WarehousePage from "./pages/warehouse/Warehouse";
import AccountingPage from "./pages/accounting/Accounting";
import HumanResourcesPage from "./pages/hr/HumanResources";
import CRM from "./pages/crm/CRM";
import PurchasingPage from "./pages/purchasing/Purchasing";
import EmailPage from "./pages/email/Email";
import Communication from "./pages/communication/Communication";
import AdminConsole from "./pages/admin/AdminConsole";
import Reports from "./pages/reports/Reports";
import SettingsPage from "./pages/settings/Settings";
import Dashboard from "./pages/dashboard/Dashboard";

import "./App.css";

// =========================================
// ERP APPLICATION MENU
// =========================================

const menus = [
  {
    path: "/",
    name: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    path: "/inventory",
    name: "Inventory",
    icon: Package,
  },
  {
    path: "/warehouse",
    name: "Warehouse",
    icon: Warehouse,
  },
  {
    path: "/accounting",
    name: "Accounting",
    icon: Wallet,
  },
  {
    path: "/hr",
    name: "Human Resources",
    icon: Users,
  },
  {
    path: "/sales",
    name: "CRM",
    icon: ShoppingCart,
  },
  {
    path: "/purchasing",
    name: "Purchasing",
    icon: Truck,
  },
  {
    path: "/email",
    name: "Email",
    icon: Mail,
  },
  {
    path: "/communication",
    name: "Communication",
    icon: MessageSquare,
  },
  {
    path: "/administration",
    name: "Administration",
    icon: ShieldCheck,
  },
  {
    path: "/reports",
    name: "Reports",
    icon: ChartColumn,
  },
  {
    path: "/settings",
    name: "Settings",
    icon: Settings,
  },
];

// =========================================
// DASHBOARD
// =========================================

// =========================================
// ERP APPLICATION LAYOUT
// =========================================

function ERPLayout() {
  const { total: unreadTotal } = useChatUnread();
  const { hasApplicationPermission, isSuperAdmin } = useAuth();

  // =========================================
  // APPLICATION ACCESS CONFIGURATION
  // =========================================

  const applicationRules = {
    inventory: {
      appCode: "inventory",
      permission: "inventory.view",
    },

    warehouse: {
      appCode: "inventory",
      permission: "warehouse.view",
    },

    accounting: {
      appCode: "accounting",
      permission: "accounting.view",
    },

    purchasing: {
      appCode: "purchasing",
      permission: "purchasing.view",
    },

    sales: {
      appCode: "crm",
      permission: "crm.view",
    },

    crm: {
      appCode: "crm",
      permission: "crm.view",
    },

    communication: {
      appCode: "communication",
      permission: "communication.view",
    },
  };

  // =========================================
  // CHECK APPLICATION ACCESS
  // =========================================

  function canAccess(path) {
    const section = path.split("/").filter(Boolean)[0];

    // ERP landing page

    if (!section) {
      return true;
    }

    // Super Admin

    if (isSuperAdmin) {
      return true;
    }

    // Administration is restricted

    if (section === "administration" || section === "admin") {
      return false;
    }

    const rule = applicationRules[section];

    if (!rule) {
      return false;
    }

    return hasApplicationPermission(rule.appCode, rule.permission);
  }

  const location = useLocation();

  const pathname = location.pathname;

  const [loadedPath, setLoadedPath] = useState(null);

  // =========================================
  // APPLICATION LOADING
  // =========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadedPath(pathname);
    }, 700);

    return () => clearTimeout(timer);
  }, [pathname]);

  if (loadedPath !== pathname) {
    return <AppLoading pathname={pathname} />;
  }

  // =========================================
  // CRM WORKSPACE
  // =========================================

  if (
  pathname === "/crm" ||
  pathname.startsWith("/crm/")
) {
  return (
    <Navigate
      to={pathname.replace(/^\/crm/, "/sales")}
      replace
    />
  );
}

  if (!canAccess(pathname)) {
    return (
      <main style={{ padding: 40, maxWidth: 620, margin: "0 auto" }}>
        <ShieldCheck size={36} />
        <h1>Access denied</h1>
        <p>
          Your account does not have permission to access this module. Contact
          your administrator.
        </p>
        <NavLink to="/">Back to ERP</NavLink>
      </main>
    );
  }

  if (pathname === "/sales" || pathname.startsWith("/sales/")) {
    return <CRM />;
  }

  // =========================================
  // COMMUNICATION WORKSPACE
  // =========================================

  if (pathname === "/communication") {
    return <Communication />;
  }

  // =========================================
  // ADMINISTRATION WORKSPACE
  // =========================================

  if (pathname === "/administration" || pathname === "/admin") {
    return <AdminConsole />;
  }

  // =========================================
  // WAREHOUSE WORKSPACE
  // =========================================

  if (pathname === "/warehouse") {
    return <WarehousePage />;
  }

  // =========================================

  if (pathname === "/inventory") {
    return <InventoryPage />;
  }

  if (pathname === "/accounting") {
    return <AccountingPage />;
  }

  if (pathname === "/hr") {
    return <HumanResourcesPage />;
  }

  if (pathname === "/purchasing") {
    return <PurchasingPage />;
  }

  if (pathname === "/email") {
    return <EmailPage />;
  }

  if (pathname === "/reports") {
    return <Reports />;
  }

  if (pathname === "/settings") {
    return <SettingsPage />;
  }

  // MAIN ERP LAYOUT
  // =========================================

  return (
    <div className="erp-layout">
      {/* MAIN SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          <h2>Safety ERP</h2>

          <small>Enterprise System</small>
        </div>

        {/* APPLICATION NAVIGATION */}

        <nav>
          {menus
            .filter((menu) => canAccess(menu.path))
            .map((menu) => {
              const Icon = menu.icon;

              return (
                <NavLink
                  key={menu.path}
                  to={
                    menu.path === "/communication" && unreadTotal > 0
                      ? "/communication?inbox=1"
                      : menu.path
                  }
                  end={menu.path === "/"}
                >
                  <Icon size={19} />

                  <span>{menu.name}</span>
                  {menu.path === "/communication" && (
                    <UnreadBadge
                      className="erp-chat-badge"
                      count={unreadTotal}
                    />
                  )}
                </NavLink>
              );
            })}
        </nav>
      </aside>

      {/* ERP WORKSPACE */}

      <div className="workspace">
        {/* TOPBAR */}

        <header className="topbar">
          <strong>Safety ERP System</strong>

          <div className="erp-topbar-right">
            <span className="erp-environment-label">
              Development Environment
            </span>

            <UserProfile />
          </div>
        </header>

        {/* APPLICATION ROUTES */}

        <main className="main-content">
          <Routes>
            {/* DASHBOARD */}

            <Route
              path="/"
              element={
                hasApplicationPermission("dashboard", "dashboard.view") ? (
                  <Dashboard />
                ) : (
                  <div style={{ padding: 24 }}>
                    <h2>Welcome to Safety ERP</h2>
                    <p>Select an available application from the menu.</p>
                  </div>
                )
              }
            />

            {/* INVENTORY */}

            <Route path="/inventory" element={<InventoryPage />} />

            {/* ACCOUNTING */}

            <Route path="/accounting" element={<AccountingPage />} />

            {/* HUMAN RESOURCES */}

            <Route path="/hr" element={<HumanResourcesPage />} />

            {/* PURCHASING */}

            <Route path="/purchasing" element={<PurchasingPage />} />

            {/* EMAIL */}

            <Route path="/email" element={<EmailPage />} />

            {/* REPORTS */}

            <Route path="/reports" element={<Reports />} />

            {/* SETTINGS */}

            <Route path="/settings" element={<SettingsPage />} />

            {/* FALLBACK */}

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

// =========================================
// MAIN APPLICATION
// =========================================

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AvatarProvider>
          <ChatUnreadProvider>
            <Routes>
              {/* LOGIN PAGE */}

              <Route path="/login" element={<Login />} />

              {/* REGISTER PAGE */}

              <Route path="/register" element={<Register />} />

              {/* PROTECTED ERP APPLICATION */}

              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <ERPLayout />
                  </ProtectedRoute>
                }
              />
            </Routes>
            <ChatNotifications />
          </ChatUnreadProvider>
        </AvatarProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
