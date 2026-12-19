import AppWorkspace from "../../layouts/AppWorkspace";
import { useState } from "react";

import {
    Truck,
    ClipboardList,
    FileText,
    Users,
    PackageCheck,
    Package,
    Search,
    Plus,
    X,
    Clock,
    CheckCircle2,
    CircleAlert,
    Eye,
    LayoutDashboard,
    ArrowRight,
    CalendarDays,
} from "lucide-react";

import "./Purchasing.css";

const menus = [
    { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
    { id: "requests", name: "Purchase Requests", icon: ClipboardList },
    { id: "orders", name: "Purchase Orders", icon: FileText },
    { id: "suppliers", name: "Suppliers", icon: Users },
    { id: "tracking", name: "Shipment Tracking", icon: Truck },
    { id: "receipt", name: "Goods Receipt", icon: PackageCheck },
    { id: "returns", name: "Purchase Returns", icon: Package },
];

const statuses = {
    Preparing: "yellow",
    Shipped: "blue",
    "In Transit": "purple",
    "Out for Delivery": "orange",
    Delivered: "green",
    Exception: "red",
};

const columns = {
    requests: ["PR Number", "Requested By", "Date", "Status"],
    orders: ["PO Number", "Supplier", "Order Date", "Amount", "Status"],
    suppliers: ["Supplier Code", "Company Name", "Contact", "Status"],
    receipt: ["Receipt No.", "PO Number", "Warehouse", "Date", "Status"],
    returns: ["Return No.", "Supplier", "Product", "Quantity", "Status"],
};

const initialForm = {
    poNumber: "",
    supplier: "",
    carrier: "",
    trackingNumber: "",
    eta: "",
    status: "Preparing",
};

export default function PurchasingPage() {

    const [activePage, setActivePage] = useState("dashboard");
    const [shipments, setShipments] = useState([]);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(initialForm);
    const [selectedId, setSelectedId] = useState(null);
    const [nextStatus, setNextStatus] = useState("");
    const [note, setNote] = useState("");

    const selected = shipments.find(
        (shipment) => shipment.id === selectedId
    );

    const filtered = shipments.filter((shipment) => {

        const text = [
            shipment.poNumber,
            shipment.supplier,
            shipment.carrier,
            shipment.trackingNumber,
        ].join(" ").toLowerCase();

        return (
            text.includes(search.trim().toLowerCase()) &&
            (!filter || shipment.status === filter)
        );

    });

    const statistics = [
        {
            title: "Total Shipments",
            value: shipments.length,
            icon: Package,
            color: "blue",
        },
        {
            title: "In Transit",
            value: shipments.filter((s) =>
                ["Shipped", "In Transit", "Out for Delivery"]
                    .includes(s.status)
            ).length,
            icon: Truck,
            color: "purple",
        },
        {
            title: "Delivered",
            value: shipments.filter((s) =>
                s.status === "Delivered"
            ).length,
            icon: CheckCircle2,
            color: "green",
        },
        {
            title: "Exceptions",
            value: shipments.filter((s) =>
                s.status === "Exception"
            ).length,
            icon: CircleAlert,
            color: "red",
        },
    ];

    const today = new Date();
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
    ].join("-");

    const upcomingDeliveries = shipments
        .filter((shipment) =>
            shipment.eta &&
            shipment.eta >= todayString &&
            shipment.status !== "Delivered"
        )
        .sort((a, b) => a.eta.localeCompare(b.eta))
        .slice(0, 5);

    const recentShipments = shipments.slice(0, 5);

    function navigateTo(page) {
        setActivePage(page);
        setSelectedId(null);
        setShowForm(false);
        setSearch("");
        setFilter("");
    }

    function createShipment() {
        navigateTo("tracking");
        setForm({ ...initialForm });
        setShowForm(true);
    }

    function saveShipment(event) {

        event.preventDefault();

        if (!form.poNumber.trim() || !form.supplier.trim()) {
            return;
        }

        const shipment = {
            ...form,
            poNumber: form.poNumber.trim(),
            supplier: form.supplier.trim(),
            carrier: form.carrier.trim(),
            trackingNumber: form.trackingNumber.trim(),
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            history: [
                {
                    status: form.status,
                    date: new Date().toISOString(),
                    note: "Shipment record created",
                },
            ],
        };

        setShipments((previous) => [
            shipment,
            ...previous,
        ]);

        setForm({ ...initialForm });
        setShowForm(false);
    }

    function openDetails(shipment) {
        navigateTo("tracking");
        setSelectedId(shipment.id);
        setNextStatus(shipment.status);
        setNote("");
    }

    function updateStatus(event) {

        event.preventDefault();

        if (!selected || !nextStatus) return;

        if (
            selected.status === nextStatus &&
            !note.trim()
        ) {
            return;
        }

        setShipments((previous) =>
            previous.map((shipment) =>
                shipment.id === selectedId
                    ? {
                        ...shipment,
                        status: nextStatus,
                        history: [
                            {
                                status: nextStatus,
                                date: new Date().toISOString(),
                                note: note.trim(),
                            },
                            ...shipment.history,
                        ],
                    }
                    : shipment
            )
        );

        setNote("");
    }

    function renderStatistics() {

        return (

            <div className="pur-stats">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (

                        <div
                            className="pur-stat-card"
                            key={stat.title}
                        >

                            <div className={`pur-stat-icon ${stat.color}`}>
                                <Icon size={23} />
                            </div>

                            <div>
                                <span>{stat.title}</span>
                                <h2>{stat.value}</h2>
                            </div>

                        </div>

                    );

                })}

            </div>

        );

    }

    function renderShipmentTable(items) {

        return (

            <div className="pur-table-wrapper">

                <table className="pur-table">

                    <thead>
                        <tr>
                            <th>PO Number</th>
                            <th>Supplier</th>
                            <th>Carrier</th>
                            <th>Tracking Number</th>
                            <th>Expected Delivery</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        {items.map((shipment) => (

                            <tr key={shipment.id}>

                                <td>{shipment.poNumber}</td>

                                <td>{shipment.supplier}</td>

                                <td>{shipment.carrier || "—"}</td>

                                <td className="pur-tracking-number">
                                    {shipment.trackingNumber || "—"}
                                </td>

                                <td>{shipment.eta || "—"}</td>

                                <td>

                                    <span
                                        className={`pur-badge ${statuses[shipment.status]}`}
                                    >
                                        {shipment.status}
                                    </span>

                                </td>

                                <td>

                                    <button
                                        className="pur-icon-button"
                                        onClick={() => openDetails(shipment)}
                                        aria-label="Shipment details"
                                    >
                                        <Eye size={18} />
                                    </button>

                                </td>

                            </tr>

                        ))}

                        {!items.length && (

                            <tr>

                                <td colSpan={7}>

                                    <div className="pur-empty">

                                        <Truck size={45} strokeWidth={1.4} />

                                        <h4>No shipments available</h4>

                                        <p>
                                            ยังไม่มีรายการจัดส่งสินค้า
                                        </p>

                                    </div>

                                </td>

                            </tr>

                        )}

                    </tbody>

                </table>

            </div>

        );

    }

    return (

        <AppWorkspace title="Safety Purchasing" description="Purchase Management" icon={Truck} items={menus} active={activePage} onNavigate={navigateTo}>
    <section className="pur-page">

            {/* Header */}

            <div className="pur-header">

                <div className="pur-heading">

                    <div className="pur-header-icon">
                        <Truck size={27} />
                    </div>

                    <div>

                        <h1>Purchasing Management</h1>

                        <p>
                            จัดการใบสั่งซื้อและติดตามการจัดส่งสินค้า
                        </p>

                    </div>

                </div>

                {["dashboard", "tracking"].includes(activePage) && (

                    <button
                        className="pur-primary"
                        onClick={createShipment}
                    >
                        <Plus size={18} />
                        New Shipment
                    </button>

                )}

            </div>

            {/* Navigation */}

            <nav className="pur-navigation">

                {menus.map((menu) => {

                    const Icon = menu.icon;

                    return (

                        <button
                            key={menu.id}
                            className={
                                activePage === menu.id
                                    ? "pur-nav-button active"
                                    : "pur-nav-button"
                            }
                            aria-pressed={activePage === menu.id}
                            onClick={() => navigateTo(menu.id)}
                        >

                            <Icon size={17} />

                            {menu.name}

                        </button>

                    );

                })}

            </nav>

            <div className="pur-notice">

                โหมดทดสอบ: ข้อมูลยังไม่ได้บันทึกลงฐานข้อมูล
                และยังไม่ได้เชื่อมต่อ API ขนส่ง

            </div>

            {/* Purchasing Dashboard */}

            {activePage === "dashboard" && (

                <>

                    <div className="pur-dashboard-heading">

                        <h2>Purchasing Overview</h2>

                        <p>
                            ภาพรวมระบบจัดซื้อและสถานะการจัดส่งสินค้า
                        </p>

                    </div>

                    {renderStatistics()}

                    {/* Quick Actions */}

                    <div className="pur-panel">

                        <div className="pur-panel-header">

                            <h3>Quick Actions</h3>

                        </div>

                        <div className="pur-quick-actions">

                            <button
                                className="pur-quick-action"
                                onClick={() => navigateTo("requests")}
                            >

                                <ClipboardList size={25} />

                                <span>Purchase Requests</span>

                                <ArrowRight size={16} />

                            </button>

                            <button
                                className="pur-quick-action"
                                onClick={() => navigateTo("orders")}
                            >

                                <FileText size={25} />

                                <span>Purchase Orders</span>

                                <ArrowRight size={16} />

                            </button>

                            <button
                                className="pur-quick-action"
                                onClick={createShipment}
                            >

                                <Truck size={25} />

                                <span>New Shipment</span>

                                <ArrowRight size={16} />

                            </button>

                            <button
                                className="pur-quick-action"
                                onClick={() => navigateTo("receipt")}
                            >

                                <PackageCheck size={25} />

                                <span>Goods Receipt</span>

                                <ArrowRight size={16} />

                            </button>

                        </div>

                    </div>

                    <div className="pur-dashboard-grid">

                        {/* Shipment Status Overview */}

                        <div className="pur-panel">

                            <div className="pur-panel-header">

                                <h3>Shipment Status Overview</h3>

                            </div>

                            <div className="pur-status-overview">

                                {Object.entries(statuses).map(
                                    ([status, color]) => {

                                        const count = shipments.filter(
                                            (shipment) =>
                                                shipment.status === status
                                        ).length;

                                        const percentage = shipments.length
                                            ? (count / shipments.length) * 100
                                            : 0;

                                        return (

                                            <div
                                                className="pur-status-row"
                                                key={status}
                                            >

                                                <div className="pur-status-label">

                                                    <span>{status}</span>

                                                    <strong>{count}</strong>

                                                </div>

                                                <div className="pur-progress">

                                                    <div
                                                        className={`pur-progress-bar ${color}`}
                                                        style={{
                                                            width: `${percentage}%`,
                                                        }}
                                                    />

                                                </div>

                                            </div>

                                        );

                                    }
                                )}

                            </div>

                        </div>

                        {/* Upcoming Deliveries */}

                        <div className="pur-panel">

                            <div className="pur-panel-header">

                                <h3>Upcoming Deliveries</h3>

                                <CalendarDays size={20} />

                            </div>

                            {upcomingDeliveries.length ? (

                                <div className="pur-delivery-list">

                                    {upcomingDeliveries.map((shipment) => (

                                        <button
                                            type="button"
                                            className="pur-delivery-item"
                                            key={shipment.id}
                                            onClick={() => openDetails(shipment)}
                                        >

                                            <div className="pur-delivery-icon">

                                                <Truck size={20} />

                                            </div>

                                            <div className="pur-delivery-info">

                                                <strong>
                                                    {shipment.poNumber}
                                                </strong>

                                                <small>
                                                    {shipment.supplier}
                                                </small>

                                            </div>

                                            <span>{shipment.eta}</span>

                                        </button>

                                    ))}

                                </div>

                            ) : (

                                <div className="pur-empty">

                                    <CalendarDays
                                        size={42}
                                        strokeWidth={1.4}
                                    />

                                    <h4>No upcoming deliveries</h4>

                                    <p>
                                        ยังไม่มีกำหนดการจัดส่งสินค้า
                                    </p>

                                </div>

                            )}

                        </div>

                    </div>

                    {/* Recent Shipments */}

                    <div className="pur-panel">

                        <div className="pur-panel-header">

                            <div>

                                <h3>Recent Shipments</h3>

                                <small>
                                    รายการจัดส่งล่าสุด
                                </small>

                            </div>

                            <button
                                className="pur-secondary"
                                onClick={() => navigateTo("tracking")}
                            >

                                View All

                                <ArrowRight size={16} />

                            </button>

                        </div>

                        {renderShipmentTable(recentShipments)}

                    </div>

                </>

            )}

            {/* Shipment Tracking */}

            {activePage === "tracking" && (

                <>

                    {renderStatistics()}

                    {/* Create Shipment */}

                    {showForm && (

                        <form
                            className="pur-panel"
                            onSubmit={saveShipment}
                        >

                            <div className="pur-panel-header">

                                <h3>New Shipment</h3>

                                <button
                                    type="button"
                                    className="pur-icon-button"
                                    onClick={() => setShowForm(false)}
                                    aria-label="Close form"
                                >

                                    <X size={20} />

                                </button>

                            </div>

                            <div className="pur-form-grid">

                                {[
                                    ["poNumber", "PO Number"],
                                    ["supplier", "Supplier"],
                                    ["carrier", "Carrier"],
                                    ["trackingNumber", "Tracking Number"],
                                ].map(([key, label]) => (

                                    <label key={key}>

                                        {label}

                                        <input
                                            required={
                                                key === "poNumber" ||
                                                key === "supplier"
                                            }
                                            value={form[key]}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    [key]: e.target.value,
                                                }))
                                            }
                                        />

                                    </label>

                                ))}

                                <label>

                                    Expected Delivery

                                    <input
                                        type="date"
                                        value={form.eta}
                                        onChange={(e) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                eta: e.target.value,
                                            }))
                                        }
                                    />

                                </label>

                                <label>

                                    Status

                                    <select
                                        value={form.status}
                                        onChange={(e) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                status: e.target.value,
                                            }))
                                        }
                                    >

                                        {Object.keys(statuses).map((status) => (

                                            <option key={status}>
                                                {status}
                                            </option>

                                        ))}

                                    </select>

                                </label>

                            </div>

                            <div className="pur-form-actions">

                                <button
                                    className="pur-primary"
                                    type="submit"
                                >
                                    Save Temporary Shipment
                                </button>

                            </div>

                        </form>

                    )}

                    {/* Shipment Table */}

                    <div className="pur-panel">

                        <div className="pur-panel-header">

                            <div>

                                <h3>Shipment Tracking</h3>

                                <small>
                                    {filtered.length} รายการ
                                </small>

                            </div>

                        </div>

                        <div className="pur-toolbar">

                            <label className="pur-search">

                                <Search size={18} />

                                <input
                                    placeholder="ค้นหา PO, Supplier, Tracking..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />

                            </label>

                            <select
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                            >

                                <option value="">All Status</option>

                                {Object.keys(statuses).map((status) => (

                                    <option key={status}>
                                        {status}
                                    </option>

                                ))}

                            </select>

                        </div>

                        {renderShipmentTable(filtered)}

                    </div>

                    {/* Shipment Details */}

                    {selected && (

                        <div className="pur-panel">

                            <div className="pur-panel-header">

                                <div>

                                    <h3>Shipment Details</h3>

                                    <small>
                                        {selected.poNumber} · {selected.supplier}
                                    </small>

                                </div>

                                <button
                                    className="pur-icon-button"
                                    onClick={() => setSelectedId(null)}
                                    aria-label="Close details"
                                >

                                    <X size={20} />

                                </button>

                            </div>

                            <div className="pur-detail-grid">

                                <div>

                                    <h4>Update Shipment Status</h4>

                                    <form
                                        className="pur-update-form"
                                        onSubmit={updateStatus}
                                    >

                                        <select
                                            value={nextStatus}
                                            onChange={(e) =>
                                                setNextStatus(e.target.value)
                                            }
                                        >

                                            {Object.keys(statuses).map((status) => (

                                                <option key={status}>
                                                    {status}
                                                </option>

                                            ))}

                                        </select>

                                        <textarea
                                            placeholder="หมายเหตุสถานะการขนส่ง..."
                                            value={note}
                                            onChange={(e) =>
                                                setNote(e.target.value)
                                            }
                                        />

                                        <button
                                            className="pur-primary"
                                            type="submit"
                                        >
                                            Update Status
                                        </button>

                                    </form>

                                </div>

                                <div>

                                    <h4>Tracking History</h4>

                                    <div className="pur-timeline">

                                        {selected.history.map((event, index) => (

                                            <div
                                                className="pur-timeline-item"
                                                key={index}
                                            >

                                                <div
                                                    className={`pur-timeline-dot ${statuses[event.status]}`}
                                                />

                                                <div>

                                                    <strong>
                                                        {event.status}
                                                    </strong>

                                                    <small>

                                                        <Clock size={13} />

                                                        {new Date(event.date)
                                                            .toLocaleString("th-TH")}

                                                    </small>

                                                    {event.note && (
                                                        <p>{event.note}</p>
                                                    )}

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                </div>

                            </div>

                        </div>

                    )}

                </>

            )}

            {/* Other Purchasing Modules */}

            {!["dashboard", "tracking"].includes(activePage) && (

                <div className="pur-panel">

                    <div className="pur-panel-header">

                        <h3>

                            {menus.find(
                                (menu) => menu.id === activePage
                            )?.name}

                        </h3>

                    </div>

                    <div className="pur-table-wrapper">

                        <table className="pur-table">

                            <thead>

                                <tr>

                                    {columns[activePage]?.map((column) => (

                                        <th key={column}>
                                            {column}
                                        </th>

                                    ))}

                                </tr>

                            </thead>

                            <tbody>

                                <tr>

                                    <td colSpan={columns[activePage]?.length}>

                                        <div className="pur-empty">

                                            <Package
                                                size={42}
                                                strokeWidth={1.4}
                                            />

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

        </section>
    </AppWorkspace>

    );

}