import Register from "./pages/auth/Register";
import { API_BASE } from "./config/api";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation,
} from "react-router-dom";
import Communication from "./pages/communication/Communication";
import AppLoading from "./components/loading/AppLoading";
import AdminConsole from "./pages/admin/AdminConsole";
import CRM from "./pages/crm/CRM";
import Login from "./pages/auth/Login";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import UserProfile from "./components/profile/UserProfile";
import WarehousePage from "./pages/warehouse/Warehouse";
import InventoryPage from "./pages/inventory/Inventory";
import AccountingPage from "./pages/accounting/Accounting";
import PurchasingPage from "./pages/purchasing/Purchasing";
import Reports from "./pages/reports/Reports";
import SettingsPage from "./pages/settings/Settings";
import HumanResourcesPage from "./pages/hr/HumanResources";
import EmailPage from "./pages/email/Email";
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

import { useEffect, useState } from "react";
import "./App.css";

const menus = [
  { path: "/", name: "Dashboard", icon: LayoutDashboard },
  { path: "/inventory", name: "Inventory", icon: Package },
  { path: "/warehouse", name: "Warehouse", icon: Warehouse },
  { path: "/accounting", name: "Accounting", icon: Wallet },
  { path: "/hr", name: "Human Resources", icon: Users },
  { path: "/sales", name: "CRM", icon: ShoppingCart },
  { path: "/purchasing", name: "Purchasing", icon: Truck },
  { path: "/email", name: "Email", icon: Mail },
  { path: "/communication", name: "Communication", icon: MessageSquare },
  { path: "/administration", name: "Administration", icon: ShieldCheck },
  { path: "/reports", name: "Reports", icon: ChartColumn },
  { path: "/settings", name: "Settings", icon: Settings },
];

function Dashboard() {
  const [status, setStatus] = useState("Connecting...");
  const [products, setProducts] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setStatus(data.success ? "Connected" : "Disconnected");
      })
      .catch(() => setStatus("Disconnected"));

    fetch(`${API_BASE}/products`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (!data.success) throw new Error();
        setProducts(data.data);
      })
      .catch(() => setProducts(null));
  }, []);

  return (
    <>
      <h1>Dashboard</h1>
      <p className="subtitle">ภาพรวมระบบบริหารจัดการองค์กร</p>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Backend Status</span>
          <h2>{status}</h2>
        </div>

        <div className="stat-card">
          <span>รายการสินค้า</span>
          <h2>{products ? products.length : "-"}</h2>
        </div>

        <div className="stat-card">
          <span>สินค้าคงเหลือ</span>
          <h2>
            {products
              ? products.reduce(
                  (sum, item) => sum + Number(item.StockQuantity || 0),
                  0,
                )
              : "-"}
          </h2>
        </div>

        <div className="stat-card">
          <span>สินค้าใกล้หมด</span>
          <h2>
            {products
              ? products.filter(
                  (item) =>
                    Number(item.StockQuantity) <=
                    Number(item.MinimumStock || 0),
                ).length
              : "-"}
          </h2>
        </div>
      </div>
    </>
  );
}

function Inventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/products`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Cannot load products");
      }

      setProducts(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = products.filter((product) =>
    `${product.SKU} ${product.ProductName} ${product.Category}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <>
      <h1>Inventory Management</h1>
      <p className="subtitle">ระบบจัดการสินค้าและสต็อก</p>

      <div className="panel">
        <div className="toolbar">
          <input
            placeholder="ค้นหา SKU หรือชื่อสินค้า..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button onClick={loadProducts}>Refresh</button>
        </div>

        {loading && <p>Loading...</p>}
        {error && <p className="error">{error}</p>}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>ชื่อสินค้า</th>
                <th>หมวดหมู่</th>
                <th>แบรนด์</th>
                <th>ราคาทุน</th>
                <th>ราคาขาย</th>
                <th>คงเหลือ</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((product) => (
                <tr key={product.ROWID}>
                  <td>{product.SKU}</td>
                  <td>{product.ProductName}</td>
                  <td>{product.Category}</td>
                  <td>{product.Brand}</td>
                  <td>{product.CostPrice}</td>
                  <td>{product.SellingPrice}</td>
                  <td>{product.StockQuantity}</td>
                </tr>
              ))}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan="7">ไม่พบข้อมูลสินค้า</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ModulePage({ name }) {
  if (name === "Warehouse") {
    return <WarehousePage />;
}
if (name === "Accounting") {
        return <AccountingPage />;
    }
if (name === "Purchasing") {
    return <PurchasingPage />;
}

  return (
    <>
      <h1>{name}</h1>
      <div className="panel">
        <h3>{name} Management</h3>
        <p>โมดูลนี้ยังไม่ได้เชื่อมต่อฐานข้อมูลและ API</p>
      </div>
    </>
  );
}

function ERPLayout() {
  const location = useLocation();

  const [loadedPath, setLoadedPath] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadedPath(location.pathname);
    }, 700);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (loadedPath !== location.pathname) {
    return <AppLoading pathname={location.pathname} />;
  }

  if (location.pathname === "/communication") {
    return <Communication />;
  }

  if (
  location.pathname === "/sales" ||
  location.pathname.startsWith("/sales/")
) {
  return <CRM />;
}

  if (
    location.pathname === "/administration" ||
    location.pathname === "/admin"
  ) {
    return <AdminConsole />;
  }

  // ใช้ return และโค้ด ERP Layout เดิมต่อจากตรงนี้

  return (
    <div className="erp-layout">
      <aside className="sidebar">
        <div className="brand">
          <h2>Safety ERP</h2>
          <small>Enterprise System</small>
        </div>

        <nav>
          {menus.map((menu) => {
            const Icon = menu.icon;

            return (
              <NavLink key={menu.path} to={menu.path} end={menu.path === "/"}>
                <Icon size={19} />
                <span>{menu.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="workspace">
        <header className="topbar">

  <strong>Safety ERP System</strong>

  <div className="erp-topbar-right">

    <span className="erp-environment-label">
      Development Environment
    </span>

    <UserProfile />

  </div>

</header>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />

            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/sales" element={<CRM />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/hr" element={<HumanResourcesPage />} />
            <Route path="/email" element={<EmailPage />} />

            {menus
              .slice(2)
              .filter(
                (menu) =>
                  menu.path !== "/communication" && menu.path !== "/sales",
              )
              .map((menu) => (
                <Route
                  key={menu.path}
                  path={menu.path}
                  element={<ModulePage name={menu.name} />}
                />
              ))}

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Login Page */}
          <Route
            path="/login"
            element={<Login />}
          />

          {/* Register Page */}
          <Route
            path="/register"
            element={<Register />}
          />
          {/* Protected ERP Application */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <ERPLayout />
              </ProtectedRoute>
            }
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

