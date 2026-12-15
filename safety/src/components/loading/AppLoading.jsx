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

import "./AppLoading.css";

const applications = {
  "/": {
    name: "Safety ERP",
    icon: LayoutDashboard,
    color: "#2563eb",
  },

  "/inventory": {
    name: "Inventory",
    icon: Package,
    color: "#2563eb",
  },

  "/warehouse": {
    name: "Warehouse",
    icon: Warehouse,
    color: "#ea580c",
  },

  "/accounting": {
    name: "Accounting",
    icon: Wallet,
    color: "#16a34a",
  },

  "/hr": {
    name: "Human Resources",
    icon: Users,
    color: "#7c3aed",
  },

  "/sales": {
    name: "Sales",
    icon: ShoppingCart,
    color: "#dc2626",
  },

  "/purchasing": {
    name: "Purchasing",
    icon: Truck,
    color: "#0891b2",
  },

  "/email": {
    name: "Email",
    icon: Mail,
    color: "#2563eb",
  },

  "/communication": {
    name: "Safety Chat",
    icon: MessageSquare,
    color: "#208c83",
  },

  "/administration": {
    name: "Administration",
    icon: ShieldCheck,
    color: "#475569",
  },

  "/reports": {
    name: "Reports",
    icon: ChartColumn,
    color: "#9333ea",
  },

  "/settings": {
    name: "Settings",
    icon: Settings,
    color: "#64748b",
  },
};

export default function AppLoading({ pathname = "/" }) {
  const app = applications[pathname] || applications["/"];

  const Icon = app.icon;

  return (
    <div
      className="erp-loading-screen"
      style={{ "--loading-color": app.color }}
      role="status"
      aria-live="polite"
    >
      <div className="erp-loading-content">

        <div className="erp-loading-icon">
          <Icon size={46} strokeWidth={1.7} />
        </div>

        <h1>{app.name}</h1>

        <p>Enterprise Management System</p>

        <div className="erp-loading-progress">
          <span />
        </div>

        <div className="erp-loading-status">
          Loading {app.name}...
        </div>

      </div>

      <footer className="erp-loading-footer">
        Powered by Safety ERP
      </footer>
    </div>
  );
}