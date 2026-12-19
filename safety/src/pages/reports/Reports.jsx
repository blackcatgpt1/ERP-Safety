import AppWorkspace from "../../layouts/AppWorkspace";
import { useState } from "react";

import {
    BarChart3,
    LayoutDashboard,
    FileText,
    Plus,
    Search,
    Star,
    Clock,
    Download,
    Package,
    Warehouse,
    Wallet,
    Users,
    ShoppingCart,
    Truck,
    Mail,
    ShieldCheck,
    Settings2,
    X,
    Eye,
    Copy,
    Trash2,
    Pencil,
    ArrowRight,
} from "lucide-react";

import "./Reports.css";

const menus = [
    { id: "overview", name: "Overview", icon: LayoutDashboard },
    { id: "all", name: "All Reports", icon: FileText },
    { id: "my", name: "My Reports", icon: Users },
    { id: "favorites", name: "Favorites", icon: Star },
    { id: "scheduled", name: "Scheduled Reports", icon: Clock },
    { id: "exports", name: "Export History", icon: Download },
];

const categories = [
    {
        id: "inventory",
        name: "Inventory",
        description: "Stock, products and inventory movement",
        icon: Package,
        color: "blue",
        fields: ["SKU", "Product Name", "Quantity", "Unit Cost", "Status"],
    },
    {
        id: "warehouse",
        name: "Warehouse",
        description: "Warehouse operations and storage",
        icon: Warehouse,
        color: "purple",
        fields: ["Warehouse", "Location", "Product", "Quantity", "Date"],
    },
    {
        id: "accounting",
        name: "Accounting",
        description: "Financial and accounting reports",
        icon: Wallet,
        color: "green",
        fields: ["Transaction No.", "Date", "Income", "Expense", "Amount"],
    },
    {
        id: "hr",
        name: "Human Resources",
        description: "Employees, attendance and leave",
        icon: Users,
        color: "orange",
        fields: ["Employee ID", "Name", "Department", "Position", "Status"],
    },
    {
        id: "crm",
        name: "CRM",
        description: "Customers, leads and sales pipeline",
        icon: ShoppingCart,
        color: "blue",
        fields: ["Customer", "Deal Name", "Amount", "Stage", "Owner"],
    },
    {
        id: "purchasing",
        name: "Purchasing",
        description: "Purchase orders and suppliers",
        icon: Truck,
        color: "purple",
        fields: ["PO Number", "Supplier", "Order Date", "Amount", "Status"],
    },
    {
        id: "email",
        name: "Email",
        description: "Email activity and delivery reports",
        icon: Mail,
        color: "green",
        fields: ["Sender", "Recipient", "Subject", "Date", "Status"],
    },
    {
        id: "administration",
        name: "Administration",
        description: "User activity and system audit",
        icon: ShieldCheck,
        color: "red",
        fields: ["User", "Action", "Module", "Date", "Status"],
    },
    {
        id: "custom",
        name: "Custom Reports",
        description: "Build your own custom report",
        icon: Settings2,
        color: "orange",
        fields: ["Name", "Date", "Category", "Amount", "Status"],
    },
];

const initialForm = {
    name: "",
    description: "",
    module: "",
    columns: [],
    dateFrom: "",
    dateTo: "",
    sortBy: "",
    sortOrder: "asc",
    format: "table",
};

export default function Reports() {

    const [activePage, setActivePage] = useState("overview");
    const [reports, setReports] = useState([]);
    const [search, setSearch] = useState("");
    const [moduleFilter, setModuleFilter] = useState("");
    const [showBuilder, setShowBuilder] = useState(false);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [preview, setPreview] = useState(null);

    const selectedCategory = categories.find(
        (category) => category.id === form.module
    );

    const statistics = [
        {
            name: "Total Reports",
            value: reports.length,
            icon: FileText,
            color: "blue",
        },
        {
            name: "My Reports",
            value: reports.length,
            icon: Users,
            color: "purple",
        },
        {
            name: "Favorites",
            value: reports.filter((report) => report.favorite).length,
            icon: Star,
            color: "orange",
        },
        {
            name: "Scheduled",
            value: 0,
            icon: Clock,
            color: "green",
        },
    ];

    const filteredReports = reports.filter((report) => {

        const matchesSearch = [
            report.name,
            report.description,
            report.module,
        ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase());

        const matchesModule =
            !moduleFilter || report.module === moduleFilter;

        const matchesPage =
            activePage !== "favorites" || report.favorite;

        return matchesSearch && matchesModule && matchesPage;

    });

    function navigateTo(page) {
        setActivePage(page);
        setSearch("");
        setModuleFilter("");
        setPreview(null);
    }

    function openBuilder(module = "") {

        setEditingId(null);

        setForm({
            ...initialForm,
            module,
            columns: [],
        });

        setShowBuilder(true);

    }

    function closeBuilder() {
        setShowBuilder(false);
        setEditingId(null);
        setForm({ ...initialForm });
    }

    function updateForm(key, value) {

        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));

    }

    function changeModule(module) {

        setForm((previous) => ({
            ...previous,
            module,
            columns: [],
            sortBy: "",
        }));

    }

    function toggleColumn(column) {

        setForm((previous) => {

            const columns = previous.columns.includes(column)
                ? previous.columns.filter((item) => item !== column)
                : [...previous.columns, column];

            return {
                ...previous,
                columns,
                sortBy: columns.includes(previous.sortBy)
                    ? previous.sortBy
                    : "",
            };

        });

    }

    function saveReport(event) {

        event.preventDefault();

        if (
            !form.name.trim() ||
            !form.module ||
            !form.columns.length
        ) {
            alert("กรุณากรอกชื่อ เลือก Module และ Columns");
            return;
        }

        if (
            form.dateFrom &&
            form.dateTo &&
            form.dateFrom > form.dateTo
        ) {
            alert("กรุณาตรวจสอบช่วงวันที่");
            return;
        }

        if (editingId) {

            setReports((previous) =>
                previous.map((report) =>
                    report.id === editingId
                        ? {
                            ...report,
                            ...form,
                            name: form.name.trim(),
                            updatedAt: new Date().toISOString(),
                        }
                        : report
                )
            );

        } else {

            setReports((previous) => [
                {
                    ...form,
                    name: form.name.trim(),
                    id: crypto.randomUUID(),
                    favorite: false,
                    createdAt: new Date().toISOString(),
                },
                ...previous,
            ]);

        }

        closeBuilder();
        navigateTo("all");

    }

    function editReport(report) {

        setEditingId(report.id);

        setForm({
            name: report.name,
            description: report.description,
            module: report.module,
            columns: [...report.columns],
            dateFrom: report.dateFrom,
            dateTo: report.dateTo,
            sortBy: report.sortBy,
            sortOrder: report.sortOrder,
            format: report.format,
        });

        setShowBuilder(true);

    }

    function toggleFavorite(id) {

        setReports((previous) =>
            previous.map((report) =>
                report.id === id
                    ? { ...report, favorite: !report.favorite }
                    : report
            )
        );

    }

    function duplicateReport(report) {

        setReports((previous) => [
            {
                ...report,
                id: crypto.randomUUID(),
                name: `${report.name} (Copy)`,
                favorite: false,
                createdAt: new Date().toISOString(),
            },
            ...previous,
        ]);

    }

    function deleteReport(id) {

        if (!window.confirm("ต้องการลบรายงานนี้หรือไม่?")) {
            return;
        }

        setReports((previous) =>
            previous.filter((report) => report.id !== id)
        );

        setPreview(null);

    }

    function renderReportTable(items) {

        return (

            <div className="rpt-table-wrapper">

                <table className="rpt-table">

                    <thead>
                        <tr>
                            <th>Report Name</th>
                            <th>Module</th>
                            <th>Format</th>
                            <th>Created Date</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        {items.map((report) => (

                            <tr key={report.id}>

                                <td>
                                    <div className="rpt-report-name">

                                        <FileText size={19} />

                                        <div>
                                            <strong>{report.name}</strong>
                                            <small>{report.description}</small>
                                        </div>

                                    </div>
                                </td>

                                <td>
                                    {categories.find(
                                        (item) => item.id === report.module
                                    )?.name}
                                </td>

                                <td>
                                    <span className="rpt-badge">
                                        {report.format}
                                    </span>
                                </td>

                                <td>
                                    {new Date(report.createdAt)
                                        .toLocaleDateString("th-TH")}
                                </td>

                                <td>

                                    <div className="rpt-actions">

                                        <button
                                            title="Favorite"
                                            className={
                                                report.favorite
                                                    ? "rpt-icon-button favorite"
                                                    : "rpt-icon-button"
                                            }
                                            onClick={() => toggleFavorite(report.id)}
                                        >
                                            <Star
                                                size={17}
                                                fill={report.favorite
                                                    ? "currentColor"
                                                    : "none"}
                                            />
                                        </button>

                                        <button
                                            title="Preview"
                                            className="rpt-icon-button"
                                            onClick={() => setPreview(report)}
                                        >
                                            <Eye size={17} />
                                        </button>

                                        <button
                                            title="Edit"
                                            className="rpt-icon-button"
                                            onClick={() => editReport(report)}
                                        >
                                            <Pencil size={17} />
                                        </button>

                                        <button
                                            title="Duplicate"
                                            className="rpt-icon-button"
                                            onClick={() => duplicateReport(report)}
                                        >
                                            <Copy size={17} />
                                        </button>

                                        <button
                                            title="Delete"
                                            className="rpt-icon-button danger"
                                            onClick={() => deleteReport(report.id)}
                                        >
                                            <Trash2 size={17} />
                                        </button>

                                    </div>

                                </td>

                            </tr>

                        ))}

                        {!items.length && (

                            <tr>

                                <td colSpan={5}>

                                    <div className="rpt-empty">

                                        <FileText size={48} strokeWidth={1.3} />

                                        <h3>No reports available</h3>

                                        <p>ยังไม่มีรายงานในรายการนี้</p>

                                        <button
                                            className="rpt-primary"
                                            onClick={() => openBuilder()}
                                        >
                                            <Plus size={17} />
                                            Create Report
                                        </button>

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

        <AppWorkspace title="Safety Reports" description="Report Management" icon={BarChart3} items={menus} active={activePage} onNavigate={navigateTo}>
    <section className="rpt-page">

            {/* Header */}

            <div className="rpt-header">

                <div className="rpt-heading">

                    <div className="rpt-header-icon">
                        <BarChart3 size={28} />
                    </div>

                    <div>
                        <h1>Reports Center</h1>
                        <p>ศูนย์กลางสร้างและจัดการรายงานทั้งหมดขององค์กร</p>
                    </div>

                </div>

                <button
                    className="rpt-primary"
                    onClick={() => openBuilder()}
                >
                    <Plus size={19} />
                    Create Report
                </button>

            </div>

            {/* Navigation */}

            <nav className="rpt-navigation">

                {menus.map((menu) => {

                    const Icon = menu.icon;

                    return (

                        <button
                            key={menu.id}
                            className={
                                activePage === menu.id
                                    ? "rpt-nav-button active"
                                    : "rpt-nav-button"
                            }
                            onClick={() => navigateTo(menu.id)}
                        >
                            <Icon size={17} />
                            {menu.name}
                        </button>

                    );

                })}

            </nav>

            <div className="rpt-notice">
                Development Mode — ยังไม่ได้เชื่อมต่อ Database และ Report API
                รายงานที่สร้างจะหายเมื่อ Refresh
            </div>

            {/* Overview */}

            {activePage === "overview" && (

                <>

                    <div className="rpt-stats">

                        {statistics.map((stat) => {

                            const Icon = stat.icon;

                            return (

                                <div
                                    className="rpt-stat-card"
                                    key={stat.name}
                                >

                                    <div className={`rpt-stat-icon ${stat.color}`}>
                                        <Icon size={25} />
                                    </div>

                                    <div>
                                        <span>{stat.name}</span>
                                        <h2>{stat.value}</h2>
                                    </div>

                                </div>

                            );

                        })}

                    </div>

                    <div className="rpt-section-heading">

                        <h2>Report Categories</h2>

                        <p>เลือกประเภทข้อมูลที่ต้องการสร้างรายงาน</p>

                    </div>

                    <div className="rpt-category-grid">

                        {categories.map((category) => {

                            const Icon = category.icon;

                            return (

                                <button
                                    key={category.id}
                                    className="rpt-category-card"
                                    onClick={() => openBuilder(category.id)}
                                >

                                    <div className={`rpt-category-icon ${category.color}`}>
                                        <Icon size={25} />
                                    </div>

                                    <h3>{category.name}</h3>

                                    <p>{category.description}</p>

                                    <div className="rpt-category-footer">

                                        <span>
                                            {reports.filter(
                                                (report) =>
                                                    report.module === category.id
                                            ).length} Reports
                                        </span>

                                        <ArrowRight size={18} />

                                    </div>

                                </button>

                            );

                        })}

                    </div>

                    <div className="rpt-panel">

                        <div className="rpt-panel-header">

                            <h3>Recent Reports</h3>

                            <button
                                className="rpt-secondary"
                                onClick={() => navigateTo("all")}
                            >
                                View All
                                <ArrowRight size={16} />
                            </button>

                        </div>

                        {renderReportTable(reports.slice(0, 5))}

                    </div>

                </>

            )}

            {/* Report Lists */}

            {["all", "my", "favorites"].includes(activePage) && (

                <div className="rpt-panel">

                    <div className="rpt-panel-header">

                        <h3>
                            {menus.find(
                                (menu) => menu.id === activePage
                            )?.name}
                        </h3>

                        <span>{filteredReports.length} Reports</span>

                    </div>

                    <div className="rpt-toolbar">

                        <label className="rpt-search">

                            <Search size={18} />

                            <input
                                placeholder="Search reports..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />

                        </label>

                        <select
                            value={moduleFilter}
                            onChange={(event) =>
                                setModuleFilter(event.target.value)
                            }
                        >

                            <option value="">All Modules</option>

                            {categories.map((category) => (

                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>

                            ))}

                        </select>

                    </div>

                    {renderReportTable(filteredReports)}

                </div>

            )}

            {/* Scheduled Reports / Export History */}

            {["scheduled", "exports"].includes(activePage) && (

                <div className="rpt-panel">

                    <div className="rpt-panel-header">
                        <h3>
                            {menus.find(
                                (menu) => menu.id === activePage
                            )?.name}
                        </h3>
                    </div>

                    <div className="rpt-empty">

                        {activePage === "scheduled"
                            ? <Clock size={48} strokeWidth={1.3} />
                            : <Download size={48} strokeWidth={1.3} />
                        }

                        <h3>Not connected</h3>

                        <p>ฟังก์ชันนี้จะเปิดใช้งานหลังเชื่อมต่อ Backend API</p>

                    </div>

                </div>

            )}

            {/* Report Builder */}

            {showBuilder && (

                <div className="rpt-modal-overlay">

                    <div
                        className="rpt-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Report Builder"
                    >

                        <div className="rpt-modal-header">

                            <div>
                                <h2>
                                    {editingId ? "Edit Report" : "Create Report"}
                                </h2>
                                <p>Report Builder</p>
                            </div>

                            <button
                                className="rpt-icon-button"
                                onClick={closeBuilder}
                                aria-label="Close"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <form onSubmit={saveReport}>

                            <div className="rpt-modal-body">

                                <h3>1. Report Information</h3>

                                <div className="rpt-form-grid">

                                    <label>
                                        Report Name *

                                        <input
                                            required
                                            value={form.name}
                                            onChange={(event) =>
                                                updateForm("name", event.target.value)
                                            }
                                            placeholder="Enter report name"
                                        />
                                    </label>

                                    <label>
                                        Module *

                                        <select
                                            required
                                            value={form.module}
                                            onChange={(event) =>
                                                changeModule(event.target.value)
                                            }
                                        >

                                            <option value="">Select Module</option>

                                            {categories.map((category) => (

                                                <option
                                                    key={category.id}
                                                    value={category.id}
                                                >
                                                    {category.name}
                                                </option>

                                            ))}

                                        </select>

                                    </label>

                                </div>

                                <label className="rpt-field">
                                    Description

                                    <textarea
                                        value={form.description}
                                        onChange={(event) =>
                                            updateForm("description", event.target.value)
                                        }
                                        placeholder="Report description"
                                    />

                                </label>

                                <h3>2. Select Columns</h3>

                                <div className="rpt-column-grid">

                                    {selectedCategory?.fields.map((column) => (

                                        <label
                                            className="rpt-checkbox"
                                            key={column}
                                        >

                                            <input
                                                type="checkbox"
                                                checked={form.columns.includes(column)}
                                                onChange={() => toggleColumn(column)}
                                            />

                                            {column}

                                        </label>

                                    ))}

                                    {!selectedCategory && (
                                        <p>กรุณาเลือก Module ก่อน</p>
                                    )}

                                </div>

                                <h3>3. Date Range</h3>

                                <div className="rpt-form-grid">

                                    <label>
                                        Start Date

                                        <input
                                            type="date"
                                            value={form.dateFrom}
                                            onChange={(event) =>
                                                updateForm("dateFrom", event.target.value)
                                            }
                                        />

                                    </label>

                                    <label>
                                        End Date

                                        <input
                                            type="date"
                                            min={form.dateFrom || undefined}
                                            value={form.dateTo}
                                            onChange={(event) =>
                                                updateForm("dateTo", event.target.value)
                                            }
                                        />

                                    </label>

                                </div>

                                <h3>4. Sorting</h3>

                                <div className="rpt-form-grid">

                                    <label>
                                        Sort By

                                        <select
                                            value={form.sortBy}
                                            onChange={(event) =>
                                                updateForm("sortBy", event.target.value)
                                            }
                                        >

                                            <option value="">Default</option>

                                            {form.columns.map((column) => (
                                                <option key={column}>{column}</option>
                                            ))}

                                        </select>

                                    </label>

                                    <label>
                                        Sort Order

                                        <select
                                            value={form.sortOrder}
                                            onChange={(event) =>
                                                updateForm("sortOrder", event.target.value)
                                            }
                                        >
                                            <option value="asc">Ascending</option>
                                            <option value="desc">Descending</option>
                                        </select>

                                    </label>

                                </div>

                                <h3>5. Report Format</h3>

                                <div className="rpt-format-grid">

                                    {[
                                        ["table", "Table"],
                                        ["bar", "Bar Chart"],
                                        ["line", "Line Chart"],
                                        ["pie", "Pie Chart"],
                                        ["donut", "Donut Chart"],
                                        ["kpi", "KPI Summary"],
                                    ].map(([value, label]) => (

                                        <button
                                            type="button"
                                            key={value}
                                            className={
                                                form.format === value
                                                    ? "rpt-format active"
                                                    : "rpt-format"
                                            }
                                            onClick={() => updateForm("format", value)}
                                        >
                                            <BarChart3 size={22} />
                                            {label}
                                        </button>

                                    ))}

                                </div>

                            </div>

                            <div className="rpt-modal-footer">

                                <button
                                    type="button"
                                    className="rpt-secondary"
                                    onClick={closeBuilder}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rpt-primary"
                                >
                                    Save Report
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* Report Preview */}

            {preview && (

                <div className="rpt-modal-overlay">

                    <div
                        className="rpt-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Report Preview"
                    >

                        <div className="rpt-modal-header">

                            <div>
                                <h2>{preview.name}</h2>
                                <p>Report Configuration Preview</p>
                            </div>

                            <button
                                className="rpt-icon-button"
                                onClick={() => setPreview(null)}
                                aria-label="Close preview"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <div className="rpt-modal-body">

                            <p>{preview.description}</p>

                            <p>
                                Format: <strong>{preview.format}</strong>
                            </p>

                            <p>
                                Date Range: {preview.dateFrom || "All"}
                                {" — "}
                                {preview.dateTo || "All"}
                            </p>

                            <div className="rpt-table-wrapper">

                                <table className="rpt-table">

                                    <thead>
                                        <tr>
                                            {preview.columns.map((column) => (
                                                <th key={column}>{column}</th>
                                            ))}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        <tr>
                                            <td colSpan={preview.columns.length}>

                                                <div className="rpt-empty">

                                                    <BarChart3 size={45} />

                                                    <h3>No data source connected</h3>

                                                    <p>
                                                        ยังไม่สามารถดึงข้อมูลจริงจากฐานข้อมูล
                                                    </p>

                                                </div>

                                            </td>
                                        </tr>
                                    </tbody>

                                </table>

                            </div>

                        </div>

                        <div className="rpt-modal-footer">

                            <button
                                className="rpt-secondary"
                                onClick={() => setPreview(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </section>
    </AppWorkspace>

    );

}