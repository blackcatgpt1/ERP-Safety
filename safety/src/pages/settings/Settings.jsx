
import { useState } from "react";

import {
    Settings,
    Search,
    Building2,
    Network,
    Globe,
    Coins,
    CalendarDays,
    Palette,
    User,
    Users,
    Shield,
    ShieldCheck,
    Lock,
    KeyRound,
    History,
    Monitor,
    LayoutDashboard,
    Package,
    Warehouse,
    Wallet,
    ShoppingCart,
    Truck,
    Mail,
    MessageSquare,
    ChartColumn,
    LayoutGrid,
    Menu,
    Workflow,
    CheckCircle2,
    SlidersHorizontal,
    FileText,
    Hash,
    Clock,
    Bell,
    Plug,
    Webhook,
    Database,
    HardDrive,
    Upload,
    Download,
    Activity,
    Server,
    Wrench,
    ChevronDown,
    ChevronRight,
    Save,
    RotateCcw,
    Info,
} from "lucide-react";

import "./Settings.css";

/* =========================================
   SETTINGS NAVIGATION
========================================= */

const groups = [
    {
        id: "general",
        name: "General Settings",
        icon: Settings,
        items: [
            { id: "company", name: "Company Profile", icon: Building2 },
            { id: "organization", name: "Organization", icon: Network },
            { id: "localization", name: "Localization", icon: Globe },
            { id: "currency", name: "Currency", icon: Coins },
            { id: "datetime", name: "Date & Time", icon: Clock },
            { id: "appearance", name: "Appearance", icon: Palette },
            { id: "fiscal", name: "Fiscal Year", icon: CalendarDays },
        ],
    },
    {
        id: "security",
        name: "Users & Security",
        icon: ShieldCheck,
        items: [
            { id: "profile", name: "My Profile", icon: User },
            { id: "users", name: "Users", icon: Users },
            { id: "roles", name: "Roles", icon: Shield },
            { id: "permissions", name: "Permissions", icon: Lock },
            { id: "password", name: "Password Policy", icon: KeyRound },
            { id: "2fa", name: "Two-Factor Authentication", icon: ShieldCheck },
            { id: "sessions", name: "Session Management", icon: Monitor },
            { id: "login-history", name: "Login History", icon: History },
            { id: "ip", name: "IP Restrictions", icon: Lock },
            { id: "audit", name: "Audit Logs", icon: FileText },
        ],
    },
    {
        id: "modules",
        name: "Module Settings",
        icon: LayoutGrid,
        items: [
            { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
            { id: "inventory", name: "Inventory", icon: Package },
            { id: "warehouse", name: "Warehouse", icon: Warehouse },
            { id: "accounting", name: "Accounting", icon: Wallet },
            { id: "hr", name: "Human Resources", icon: Users },
            { id: "crm", name: "CRM", icon: ShoppingCart },
            { id: "purchasing", name: "Purchasing", icon: Truck },
            { id: "email", name: "Email", icon: Mail },
            { id: "communication", name: "Communication", icon: MessageSquare },
            { id: "reports", name: "Reports", icon: ChartColumn },
            { id: "module-management", name: "Module Management", icon: LayoutGrid },
            { id: "menu-management", name: "Menu Management", icon: Menu },
        ],
    },
    {
        id: "automation",
        name: "Automation & Customization",
        icon: Workflow,
        items: [
            { id: "workflow", name: "Workflow Rules", icon: Workflow },
            { id: "approval", name: "Approval Process", icon: CheckCircle2 },
            { id: "custom-fields", name: "Custom Fields", icon: SlidersHorizontal },
            { id: "custom-layouts", name: "Custom Layouts", icon: LayoutGrid },
            { id: "numbering", name: "Numbering Series", icon: Hash },
            { id: "templates", name: "Document Templates", icon: FileText },
            { id: "scheduled", name: "Scheduled Tasks", icon: Clock },
            { id: "notifications", name: "Notification Rules", icon: Bell },
        ],
    },
    {
        id: "integrations",
        name: "Integrations",
        icon: Plug,
        items: [
            { id: "api", name: "API Management", icon: Plug },
            { id: "api-keys", name: "API Keys", icon: KeyRound },
            { id: "webhooks", name: "Webhooks", icon: Webhook },
            { id: "ecommerce", name: "E-commerce", icon: ShoppingCart },
            { id: "shipping", name: "Shipping Providers", icon: Truck },
            { id: "payment", name: "Payment Gateway", icon: Wallet },
            { id: "external", name: "External Applications", icon: Plug },
        ],
    },
    {
        id: "system",
        name: "System & Maintenance",
        icon: Server,
        items: [
            { id: "system-info", name: "System Information", icon: Info },
            { id: "database", name: "Database Management", icon: Database },
            { id: "backup", name: "Backup & Restore", icon: HardDrive },
            { id: "import", name: "Import Data", icon: Upload },
            { id: "export", name: "Export Data", icon: Download },
            { id: "storage", name: "Storage Management", icon: HardDrive },
            { id: "system-logs", name: "System Logs", icon: FileText },
            { id: "api-logs", name: "API Logs", icon: History },
            { id: "health", name: "Health Monitoring", icon: Activity },
            { id: "maintenance", name: "Maintenance Mode", icon: Wrench },
        ],
    },
];

/* =========================================
   FORM CONFIGURATION
========================================= */

const field = (key, label, type = "text", options = []) => ({
    key,
    label,
    type,
    options,
});

const configurations = {

    company: {
        description: "จัดการข้อมูลบริษัทและรายละเอียดสำหรับเอกสารทางธุรกิจ",
        fields: [
            field("companyName", "Company Name"),
            field("companyNameThai", "Company Name (Thai)"),
            field("taxId", "Tax ID"),
            field("registrationNumber", "Registration Number"),
            field("email", "Company Email", "email"),
            field("phone", "Phone Number", "tel"),
            field("website", "Website", "url"),
            field("industry", "Industry"),
            field("address", "Company Address", "textarea"),
            field("city", "City / Province"),
            field("postalCode", "Postal Code"),
            field("country", "Country", "select", [
                "Thailand", "Singapore", "Malaysia",
                "Vietnam", "China", "Japan", "Other",
            ]),
        ],
    },

    organization: {
        description: "กำหนดโครงสร้างองค์กร สาขา และแผนก",
        fields: [
            field("organizationName", "Organization Name"),
            field("branchCode", "Default Branch Code"),
            field("department", "Default Department"),
            field("multiBranch", "Enable Multiple Branches", "toggle"),
        ],
    },

    localization: {
        description: "กำหนดภาษาและการตั้งค่าตามภูมิภาค",
        fields: [
            field("language", "System Language", "select", [
                "English", "Thai", "Chinese", "Japanese",
            ]),
            field("timezone", "Time Zone", "select", [
                "Asia/Bangkok",
                "Asia/Singapore",
                "Asia/Tokyo",
                "Asia/Shanghai",
                "UTC",
            ]),
            field("locale", "Locale", "select", [
                "th-TH", "en-US", "en-GB",
            ]),
        ],
    },

    currency: {
        description: "กำหนดสกุลเงินหลักและรูปแบบการแสดงราคา",
        fields: [
            field("currency", "Base Currency", "select", [
                "THB", "USD", "EUR", "JPY", "CNY", "SGD",
            ]),
            field("symbol", "Currency Symbol"),
            field("decimal", "Decimal Places", "select", [
                "0", "2", "3", "4",
            ]),
            field("multiCurrency", "Enable Multi Currency", "toggle"),
        ],
    },

    datetime: {
        description: "กำหนดรูปแบบวันที่และเวลา",
        fields: [
            field("dateFormat", "Date Format", "select", [
                "DD/MM/YYYY",
                "MM/DD/YYYY",
                "YYYY-MM-DD",
            ]),
            field("timeFormat", "Time Format", "select", [
                "24 Hours", "12 Hours",
            ]),
            field("weekStart", "First Day of Week", "select", [
                "Monday", "Sunday",
            ]),
        ],
    },

    appearance: {
        description: "กำหนดรูปแบบการแสดงผลของระบบ",
        fields: [
            field("theme", "Theme", "select", [
                "Light", "Dark", "System Default",
            ]),
            field("primaryColor", "Primary Color", "color"),
            field("compactSidebar", "Compact Sidebar", "toggle"),
            field("animations", "Enable Animations", "toggle"),
        ],
    },

    fiscal: {
        description: "กำหนดรอบระยะเวลาบัญชี",
        fields: [
            field("startDate", "Fiscal Year Start", "date"),
            field("endDate", "Fiscal Year End", "date"),
        ],
    },

    dashboard: {
        description: "กำหนดข้อมูลที่ต้องการแสดงบน Dashboard",
        fields: [
            field("sales", "Show Sales Summary", "toggle"),
            field("inventory", "Show Inventory Summary", "toggle"),
            field("purchasing", "Show Purchasing Summary", "toggle"),
            field("activities", "Show Recent Activities", "toggle"),
            field("refresh", "Refresh Interval (Seconds)", "number"),
        ],
    },

    inventory: {
        description: "ตั้งค่าการจัดการสินค้าและสินค้าคงคลัง",
        fields: [
            field("skuPrefix", "SKU Prefix"),
            field("defaultUnit", "Default Unit"),
            field("stockAlert", "Low Stock Threshold", "number"),
            field("negativeStock", "Allow Negative Stock", "toggle"),
            field("batchTracking", "Enable Batch Tracking", "toggle"),
            field("serialTracking", "Enable Serial Number", "toggle"),
            field("barcode", "Enable Barcode", "toggle"),
            field("expiryTracking", "Enable Expiry Date", "toggle"),
        ],
    },

    warehouse: {
        description: "ตั้งค่าการทำงานของคลังสินค้า",
        fields: [
            field("warehouseCode", "Default Warehouse Code"),
            field("locationPrefix", "Location Prefix"),
            field("multiWarehouse", "Multiple Warehouses", "toggle"),
            field("binLocation", "Enable Bin Location", "toggle"),
            field("barcode", "Barcode Scanning", "toggle"),
            field("stockTransfer", "Stock Transfer Approval", "toggle"),
        ],
    },

    accounting: {
        description: "ตั้งค่าภาษีและเอกสารบัญชี",
        fields: [
            field("taxRate", "Default VAT (%)", "number"),
            field("paymentTerms", "Payment Terms (Days)", "number"),
            field("invoicePrefix", "Invoice Prefix"),
            field("receiptPrefix", "Receipt Prefix"),
            field("withholdingTax", "Enable Withholding Tax", "toggle"),
            field("autoInvoice", "Automatic Invoice", "toggle"),
        ],
    },

    hr: {
        description: "ตั้งค่าการทำงานและข้อมูลพนักงาน",
        fields: [
            field("employeePrefix", "Employee ID Prefix"),
            field("workStart", "Work Start Time", "time"),
            field("workEnd", "Work End Time", "time"),
            field("annualLeave", "Annual Leave (Days)", "number"),
            field("attendance", "Enable Attendance", "toggle"),
            field("overtime", "Enable Overtime", "toggle"),
        ],
    },

    crm: {
        description: "ตั้งค่าระบบลูกค้าสัมพันธ์และการขาย",
        fields: [
            field("leadPrefix", "Lead Prefix"),
            field("dealPrefix", "Deal Prefix"),
            field("pipeline", "Default Sales Pipeline"),
            field("autoAssign", "Automatic Lead Assignment", "toggle"),
            field("duplicateCheck", "Duplicate Detection", "toggle"),
            field("salesNotification", "Sales Notifications", "toggle"),
        ],
    },

    purchasing: {
        description: "ตั้งค่าใบขอซื้อ ใบสั่งซื้อ และการอนุมัติ",
        fields: [
            field("prPrefix", "Purchase Request Prefix"),
            field("poPrefix", "Purchase Order Prefix"),
            field("supplierPrefix", "Supplier Code Prefix"),
            field("approvalRequired", "Require Purchase Approval", "toggle"),
            field("shipmentTracking", "Enable Shipment Tracking", "toggle"),
            field("goodsReceipt", "Enable Goods Receipt", "toggle"),
            field("purchaseReturns", "Enable Purchase Returns", "toggle"),
        ],
    },

    email: {
        description: "กำหนดค่าพื้นฐานสำหรับระบบอีเมล",
        fields: [
            field("senderName", "Sender Name"),
            field("senderEmail", "Sender Email", "email"),
            field("signature", "Email Signature", "textarea"),
            field("notifications", "Email Notifications", "toggle"),
        ],
    },

    communication: {
        description: "ตั้งค่าระบบแชตและการสื่อสารภายใน",
        fields: [
            field("defaultChannel", "Default Channel"),
            field("directMessages", "Enable Direct Messages", "toggle"),
            field("fileSharing", "Enable File Sharing", "toggle"),
            field("notifications", "Chat Notifications", "toggle"),
            field("messageEditing", "Allow Message Editing", "toggle"),
        ],
    },

    reports: {
        description: "กำหนดรูปแบบรายงานและการส่งออก",
        fields: [
            field("defaultFormat", "Default Export Format", "select", [
                "CSV", "Excel", "PDF",
            ]),
            field("pageSize", "Default Page Size", "select", [
                "A4", "A3", "Letter",
            ]),
            field("orientation", "Page Orientation", "select", [
                "Portrait", "Landscape",
            ]),
            field("companyHeader", "Show Company Header", "toggle"),
            field("pageNumber", "Show Page Number", "toggle"),
        ],
    },

    numbering: {
        description: "กำหนดรูปแบบเลขเอกสาร",
        fields: [
            field("quotation", "Quotation Prefix"),
            field("salesOrder", "Sales Order Prefix"),
            field("purchaseOrder", "Purchase Order Prefix"),
            field("invoice", "Invoice Prefix"),
            field("receipt", "Receipt Prefix"),
            field("delivery", "Delivery Note Prefix"),
            field("digits", "Running Number Digits", "number"),
            field("year", "Include Year", "toggle"),
        ],
    },

    notifications: {
        description: "กำหนดการแจ้งเตือนของระบบ",
        fields: [
            field("email", "Email Notifications", "toggle"),
            field("desktop", "Desktop Notifications", "toggle"),
            field("inventory", "Low Stock Alerts", "toggle"),
            field("purchasing", "Purchase Order Alerts", "toggle"),
            field("crm", "CRM Notifications", "toggle"),
            field("system", "System Notifications", "toggle"),
        ],
    },
};

/* =========================================
   MODULE LIST
========================================= */

const moduleList = [
    { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
    { id: "inventory", name: "Inventory", icon: Package },
    { id: "warehouse", name: "Warehouse", icon: Warehouse },
    { id: "accounting", name: "Accounting", icon: Wallet },
    { id: "hr", name: "Human Resources", icon: Users },
    { id: "crm", name: "CRM", icon: ShoppingCart },
    { id: "purchasing", name: "Purchasing", icon: Truck },
    { id: "email", name: "Email", icon: Mail },
    { id: "communication", name: "Communication", icon: MessageSquare },
    { id: "administration", name: "Administration", icon: ShieldCheck },
    { id: "reports", name: "Reports", icon: ChartColumn },
    { id: "settings", name: "Settings", icon: Settings },
];

const initialValues = {
    localization: {
        language: "English",
        timezone: "Asia/Bangkok",
        locale: "th-TH",
    },
    currency: {
        currency: "THB",
        symbol: "฿",
        decimal: "2",
    },
    datetime: {
        dateFormat: "DD/MM/YYYY",
        timeFormat: "24 Hours",
        weekStart: "Monday",
    },
    appearance: {
        theme: "Light",
        primaryColor: "#2563eb",
        animations: true,
    },
};

const initialModules = moduleList.map((module) => ({
    id: module.id,
    name: module.name,
    enabled: true,
}));

/* =========================================
   MAIN COMPONENT
========================================= */

export default function SettingsPage() {

    const [activeMenu, setActiveMenu] = useState("company");

    const [search, setSearch] = useState("");

    const [expanded, setExpanded] = useState({
        general: true,
        security: false,
        modules: false,
        automation: false,
        integrations: false,
        system: false,
    });

    const [values, setValues] = useState(initialValues);

    const [savedValues, setSavedValues] = useState(initialValues);

    const [modules, setModules] = useState(initialModules);

    const [savedModules, setSavedModules] = useState(initialModules);

    const [message, setMessage] = useState("");

    const allItems = groups.flatMap((group) => group.items);

    const activeItem = allItems.find(
        (item) => item.id === activeMenu
    );

    const config = configurations[activeMenu];

    const ActiveIcon = activeItem?.icon || Settings;

    const currentValues = values[activeMenu] || {};

    const isModulePage = [
        "module-management",
        "menu-management",
    ].includes(activeMenu);

    const hasChanges = isModulePage
        ? JSON.stringify(modules) !== JSON.stringify(savedModules)
        : JSON.stringify(currentValues) !==
          JSON.stringify(savedValues[activeMenu] || {});

    /* Navigation */

    function toggleGroup(id) {

        setExpanded((previous) => ({
            ...previous,
            [id]: !previous[id],
        }));

    }

    function selectMenu(id) {

        setActiveMenu(id);
        setMessage("");

    }

    /* Form */

    function updateValue(key, value) {

        setValues((previous) => ({
            ...previous,
            [activeMenu]: {
                ...(previous[activeMenu] || {}),
                [key]: value,
            },
        }));

        setMessage("");

    }

    function saveChanges(event) {

        event.preventDefault();

        if (isModulePage) {

            setSavedModules(
                modules.map((module) => ({ ...module }))
            );

        } else {

            setSavedValues((previous) => ({
                ...previous,
                [activeMenu]: { ...currentValues },
            }));

        }

        setMessage(
            "บันทึกค่าฉบับทดสอบแล้ว ยังไม่ได้บันทึกลงฐานข้อมูลหรือใช้งานจริง"
        );

    }

    function resetChanges() {

        if (isModulePage) {

            setModules(
                savedModules.map((module) => ({ ...module }))
            );

        } else {

            setValues((previous) => ({
                ...previous,
                [activeMenu]: {
                    ...(savedValues[activeMenu] || {}),
                },
            }));

        }

        setMessage("");

    }

    function toggleModule(id) {

        if (["settings", "administration"].includes(id)) {
            return;
        }

        setModules((previous) =>
            previous.map((module) =>
                module.id === id
                    ? { ...module, enabled: !module.enabled }
                    : module
            )
        );

        setMessage("");

    }

    function moveModule(index, direction) {

        const target = index + direction;

        if (target < 0 || target >= modules.length) {
            return;
        }

        setModules((previous) => {

            const next = [...previous];

            [next[index], next[target]] = [
                next[target],
                next[index],
            ];

            return next;

        });

        setMessage("");

    }

    /* =========================================
       RENDER FORM FIELD
    ========================================= */

    function renderField(item) {

        const value = currentValues[item.key];

        if (item.type === "toggle") {

            return (

                <div className="set-toggle-row" key={item.key}>

                    <div>
                        <strong>{item.label}</strong>
                        <small>Enable or disable this option</small>
                    </div>

                    <button
                        type="button"
                        role="switch"
                        aria-label={item.label}
                        aria-checked={Boolean(value)}
                        className={`set-switch ${value ? "active" : ""}`}
                        onClick={() =>
                            updateValue(item.key, !value)
                        }
                    >
                        <span />
                    </button>

                </div>

            );

        }

        return (

            <label
                key={item.key}
                className={`set-field ${
                    item.type === "textarea" ? "full-width" : ""
                }`}
            >

                <span>{item.label}</span>

                {item.type === "select" ? (

                    <select
                        value={value ?? ""}
                        onChange={(event) =>
                            updateValue(item.key, event.target.value)
                        }
                    >

                        <option value="">Select option</option>

                        {item.options.map((option) => (

                            <option key={option} value={option}>
                                {option}
                            </option>

                        ))}

                    </select>

                ) : item.type === "textarea" ? (

                    <textarea
                        value={value ?? ""}
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                        onChange={(event) =>
                            updateValue(item.key, event.target.value)
                        }
                    />

                ) : (

                    <input
                        type={item.type}
                        min={item.type === "number" ? 0 : undefined}
                        step={item.type === "number" ? "any" : undefined}
                        value={
                            value ??
                            (item.type === "color" ? "#2563eb" : "")
                        }
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                        onChange={(event) =>
                            updateValue(item.key, event.target.value)
                        }
                    />

                )}

            </label>

        );

    }

    /* =========================================
       PAGE
    ========================================= */

    return (

        <section className="set-page">

            {/* Page Header */}

            <div className="set-header">

                <div className="set-heading">

                    <div className="set-header-icon">
                        <Settings size={28} />
                    </div>

                    <div>
                        <h1>Settings Center</h1>
                        <p>
                            จัดการการตั้งค่าระบบและโมดูลทั้งหมดขององค์กร
                        </p>
                    </div>

                </div>

                <span className="set-environment">
                    Development Mode
                </span>

            </div>

            <div className="set-notice">

                <Info size={18} />

                <span>
                    โหมดพัฒนา: การตั้งค่าเป็นฉบับทดสอบในหน่วยความจำ
                    ยังไม่เชื่อมต่อ Backend API และ PostgreSQL
                </span>

            </div>

            <div className="set-layout">

                {/* Settings Sidebar */}

                <aside className="set-sidebar">

                    <div className="set-search-box">

                        <Search size={18} />

                        <input
                            placeholder="Search settings..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                    </div>

                    <div className="set-navigation">

                        {groups.map((group) => {

                            const GroupIcon = group.icon;

                            const keyword = search.trim().toLowerCase();

                            const items = group.items.filter((item) =>
                                !keyword ||
                                item.name.toLowerCase().includes(keyword) ||
                                group.name.toLowerCase().includes(keyword)
                            );

                            if (!items.length) return null;

                            const isOpen = expanded[group.id] || !!keyword;

                            return (

                                <div
                                    className="set-nav-group"
                                    key={group.id}
                                >

                                    <button
                                        type="button"
                                        className="set-group-button"
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                            toggleGroup(group.id)
                                        }
                                    >

                                        <GroupIcon size={18} />

                                        <span>{group.name}</span>

                                        {isOpen
                                            ? <ChevronDown size={15} />
                                            : <ChevronRight size={15} />
                                        }

                                    </button>

                                    {isOpen && (

                                        <div className="set-group-items">

                                            {items.map((item) => {

                                                const Icon = item.icon;

                                                return (

                                                    <button
                                                        type="button"
                                                        key={item.id}
                                                        className={
                                                            activeMenu === item.id
                                                                ? "set-nav-item active"
                                                                : "set-nav-item"
                                                        }
                                                        onClick={() =>
                                                            selectMenu(item.id)
                                                        }
                                                    >

                                                        <Icon size={16} />

                                                        <span>{item.name}</span>

                                                    </button>

                                                );

                                            })}

                                        </div>

                                    )}

                                </div>

                            );

                        })}

                        {search.trim() && !groups.some((group) =>
                            group.name.toLowerCase().includes(
                                search.trim().toLowerCase()
                            ) ||
                            group.items.some((item) =>
                                item.name.toLowerCase().includes(
                                    search.trim().toLowerCase()
                                )
                            )
                        ) && (

                            <div className="set-search-empty">
                                No settings found
                            </div>

                        )}

                    </div>

                </aside>

                {/* Content */}

                <main className="set-content">

                    <div className="set-panel">

                        <div className="set-panel-header">

                            <div className="set-panel-icon">
                                <ActiveIcon size={24} />
                            </div>

                            <div>

                                <h2>{activeItem?.name}</h2>

                                <p>
                                    {config?.description ||
                                        "จัดการการตั้งค่าและการทำงานของระบบ"}
                                </p>

                            </div>

                        </div>

                        {/* Configurable Settings */}

                        {config && (

                            <form onSubmit={saveChanges}>

                                <div className="set-panel-body">

                                    <div className="set-form-grid">

                                        {config.fields
                                            .filter((item) =>
                                                item.type !== "toggle"
                                            )
                                            .map(renderField)}

                                    </div>

                                    {config.fields.some((item) =>
                                        item.type === "toggle"
                                    ) && (

                                        <div className="set-toggle-section">

                                            <h3>Preferences</h3>

                                            {config.fields
                                                .filter((item) =>
                                                    item.type === "toggle"
                                                )
                                                .map(renderField)}

                                        </div>

                                    )}

                                </div>

                                <div className="set-panel-footer">

                                    <span className="set-change-status">
                                        {hasChanges
                                            ? "Unsaved changes"
                                            : "No unsaved changes"}
                                    </span>

                                    <button
                                        type="button"
                                        className="set-secondary"
                                        disabled={!hasChanges}
                                        onClick={resetChanges}
                                    >
                                        <RotateCcw size={17} />
                                        Reset
                                    </button>

                                    <button
                                        type="submit"
                                        className="set-primary"
                                        disabled={!hasChanges}
                                    >
                                        <Save size={17} />
                                        Save Draft
                                    </button>

                                </div>

                            </form>

                        )}

                        {/* Module & Menu Management */}

                        {isModulePage && (

                            <form onSubmit={saveChanges}>

                                <div className="set-panel-body">

                                    <div className="set-inline-notice">
                                        การเปิด-ปิดและจัดลำดับเมนูส่วนนี้
                                        เป็นการตั้งค่าฉบับทดสอบ
                                        ยังไม่มีผลกับ Sidebar หลัก
                                    </div>

                                    <div className="set-module-list">

                                        {modules.map((module, index) => {

                                            const Icon = moduleList.find(
                                                (item) => item.id === module.id
                                            )?.icon || Package;

                                            const locked = [
                                                "settings",
                                                "administration",
                                            ].includes(module.id);

                                            return (

                                                <div
                                                    className="set-module-row"
                                                    key={module.id}
                                                >

                                                    <div className="set-module-icon">
                                                        <Icon size={20} />
                                                    </div>

                                                    <div className="set-module-info">

                                                        <strong>
                                                            {module.name}
                                                        </strong>

                                                        <small>
                                                            {locked
                                                                ? "Core Module"
                                                                : module.enabled
                                                                    ? "Enabled"
                                                                    : "Disabled"}
                                                        </small>

                                                    </div>

                                                    {activeMenu === "menu-management" && (

                                                        <div className="set-order-actions">

                                                            <button
                                                                type="button"
                                                                disabled={index === 0}
                                                                aria-label={`Move ${module.name} up`}
                                                                onClick={() =>
                                                                    moveModule(index, -1)
                                                                }
                                                            >
                                                                ↑
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    index === modules.length - 1
                                                                }
                                                                aria-label={`Move ${module.name} down`}
                                                                onClick={() =>
                                                                    moveModule(index, 1)
                                                                }
                                                            >
                                                                ↓
                                                            </button>

                                                        </div>

                                                    )}

                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-label={module.name}
                                                        aria-checked={module.enabled}
                                                        disabled={locked}
                                                        className={`set-switch ${
                                                            module.enabled ? "active" : ""
                                                        }`}
                                                        onClick={() =>
                                                            toggleModule(module.id)
                                                        }
                                                    >
                                                        <span />
                                                    </button>

                                                </div>

                                            );

                                        })}

                                    </div>

                                </div>

                                <div className="set-panel-footer">

                                    <span className="set-change-status">
                                        {hasChanges
                                            ? "Unsaved changes"
                                            : "No unsaved changes"}
                                    </span>

                                    <button
                                        type="button"
                                        className="set-secondary"
                                        disabled={!hasChanges}
                                        onClick={resetChanges}
                                    >
                                        <RotateCcw size={17} />
                                        Reset
                                    </button>

                                    <button
                                        type="submit"
                                        className="set-primary"
                                        disabled={!hasChanges}
                                    >
                                        <Save size={17} />
                                        Save Draft
                                    </button>

                                </div>

                            </form>

                        )}

                        {/* System Information */}

                        {activeMenu === "system-info" && (

                            <div className="set-panel-body">

                                <div className="set-system-grid">

                                    {[
                                        ["Application", "Safety ERP"],
                                        ["Frontend", "React + Vite"],
                                        ["Backend Architecture", "Node.js + Express"],
                                        ["Database Architecture", "PostgreSQL"],
                                        ["Environment", import.meta.env.MODE],
                                        ["Settings API", "Not connected"],
                                    ].map(([label, value]) => (

                                        <div
                                            className="set-system-card"
                                            key={label}
                                        >
                                            <span>{label}</span>
                                            <strong>{value}</strong>
                                        </div>

                                    ))}

                                </div>

                            </div>

                        )}

                        {/* Pending Backend Modules */}

                        {!config &&
                            !isModulePage &&
                            activeMenu !== "system-info" && (

                            <div className="set-empty">

                                <ActiveIcon size={52} strokeWidth={1.3} />

                                <h3>{activeItem?.name}</h3>

                                <p>
                                    ฟังก์ชันนี้จำเป็นต้องเชื่อมต่อ Backend API
                                    และตรวจสอบสิทธิ์ก่อนเปิดใช้งาน
                                </p>

                                <span className="set-pending">
                                    Pending Backend Integration
                                </span>

                            </div>

                        )}

                    </div>

                    {message && (

                        <div className="set-feedback" role="status">

                            <Info size={20} />

                            {message}

                        </div>

                    )}

                </main>

            </div>

        </section>

    );

}