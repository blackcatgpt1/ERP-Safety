import { useState } from "react";
import AppWorkspace from "../../layouts/AppWorkspace";

import {
  Warehouse,
  LayoutDashboard,
  Package,
  MapPin,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  SlidersHorizontal,
  ClipboardList,
  Inbox,
} from "lucide-react";

import "./Warehouse.css";

const menus = [
  { id: "overview", name: "Overview", icon: LayoutDashboard },
  { id: "warehouses", name: "Warehouses", icon: Warehouse },
  { id: "locations", name: "Storage Locations", icon: MapPin },
  { id: "movements", name: "Stock Movements", icon: ClipboardList },
  { id: "receipt", name: "Goods Receipt", icon: ArrowDownToLine },
  { id: "issue", name: "Goods Issue", icon: ArrowUpFromLine },
  { id: "transfer", name: "Stock Transfer", icon: ArrowLeftRight },
  { id: "adjustment", name: "Stock Adjustment", icon: SlidersHorizontal },
];

const columns = {
  warehouses: ["Warehouse Code", "Warehouse Name", "Address", "Status"],

  locations: ["Location Code", "Warehouse", "Zone", "Rack", "Status"],

  movements: ["Reference", "Product", "Movement Type", "Quantity", "Date"],

  receipt: ["Receipt No.", "Supplier", "Warehouse", "Quantity", "Status"],

  issue: ["Issue No.", "Customer", "Warehouse", "Quantity", "Status"],

  transfer: ["Transfer No.", "From Warehouse", "To Warehouse", "Status"],

  adjustment: ["Reference", "Product", "Previous Stock", "Adjusted Stock", "Status"],
};

const stats = [
  { label: "Total Warehouses", icon: Warehouse, color: "blue" },
  { label: "Storage Locations", icon: MapPin, color: "purple" },
  { label: "Stock Received", icon: ArrowDownToLine, color: "green" },
  { label: "Stock Issued", icon: ArrowUpFromLine, color: "orange" },
];

function WarehousePage() {

  const [activePage, setActivePage] = useState("overview");

  const currentMenu = menus.find(
    (menu) => menu.id === activePage
  );

  return (

    <AppWorkspace
        title="Safety Warehouse"
        description="Warehouse Management"
        icon={Warehouse}
        items={menus}
        active={activePage}
        onNavigate={setActivePage}
    >

    <div className="wh-page">

      {/* Page Header */}

      <div className="wh-header">

        <div className="wh-header-icon">
          <Warehouse size={28} />
        </div>

        <div>
          <h1>Warehouse Management</h1>
          <p>Manage warehouses, stock and inventory movements.</p>
        </div>

      </div>

      {/* Module Navigation */}

      <nav className="wh-navigation">

        {menus.map((menu) => {

          const Icon = menu.icon;

          return (

            <button
              key={menu.id}
              className={
                activePage === menu.id
                  ? "wh-nav-button active"
                  : "wh-nav-button"
              }
              onClick={() => setActivePage(menu.id)}
            >
              <Icon size={17} />
              {menu.name}
            </button>

          );

        })}

      </nav>

      {/* Warehouse Overview */}

      {activePage === "overview" ? (

        <>

          <div className="wh-stats-grid">

            {stats.map((stat) => {

              const Icon = stat.icon;

              return (

                <div className="wh-stat-card" key={stat.label}>

                  <div className={`wh-stat-icon ${stat.color}`}>
                    <Icon size={23} />
                  </div>

                  <div>
                    <span>{stat.label}</span>
                    <h2>—</h2>
                  </div>

                </div>

              );

            })}

          </div>

          {/* Quick Navigation */}

          <div className="wh-panel">

            <h3>Warehouse Operations</h3>

            <div className="wh-operations">

              {menus.slice(3).map((menu) => {

                const Icon = menu.icon;

                return (

                  <button
                    className="wh-operation-card"
                    key={menu.id}
                    onClick={() => setActivePage(menu.id)}
                  >
                    <Icon size={25} />
                    <span>{menu.name}</span>
                  </button>

                );

              })}

            </div>

          </div>

          {/* Recent Stock Movements */}

          <div className="wh-panel">

            <h3>Recent Stock Movements</h3>

            <div className="wh-empty">

              <Inbox size={42} strokeWidth={1.4} />

              <h4>No stock movement data</h4>

              <p>Warehouse data will appear when the API is connected.</p>

            </div>

          </div>

        </>

      ) : (

        /* Other Warehouse Pages */

        <div className="wh-panel">

          <h3>{currentMenu?.name}</h3>

          <div className="wh-table-wrapper">

            <table className="wh-table">

              <thead>

                <tr>

                  {columns[activePage]?.map((column) => (
                    <th key={column}>{column}</th>
                  ))}

                </tr>

              </thead>

              <tbody>

                <tr>

                  <td colSpan={columns[activePage]?.length}>

                    <div className="wh-empty">

                      <Package size={40} strokeWidth={1.4} />

                      <h4>No records available</h4>

                      <p>Waiting for API connection.</p>

                    </div>

                  </td>

                </tr>

              </tbody>

            </table>

          </div>

        </div>

      )}

    </div>
</AppWorkspace>
  );
  

}


export default WarehousePage;