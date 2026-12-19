import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Activity,
    ArrowRight,
    Boxes,
    CalendarDays,
    ChartColumn,
    CircleAlert,
    Handshake,
    Mail,
    MessageSquare,
    Package,
    RefreshCw,
    Settings,
    ShieldCheck,
    ShoppingCart,
    Truck,
    Users,
    Wallet,
    Warehouse,
} from "lucide-react";

import { API_BASE } from "../../config/api";

import "./Dashboard.css";

// =========================================
// API CONFIGURATION
// =========================================

const sources = {
    health: {
        path: "/",
        root: true,
    },
    products: {
        path: "/products",
        array: true,
    },
    crm: {
        path: "/crm/overview",
    },
    pipeline: {
        path: "/crm/pipeline",
        array: true,
    },
    leads: {
        path: "/crm/lead-sources",
        array: true,
    },
};

// =========================================
// APPLICATIONS
// =========================================

const applications = [
    {
        name: "Inventory",
        description: "สินค้าและสต็อก",
        path: "/inventory",
        icon: Package,
        color: "blue",
    },
    {
        name: "Warehouse",
        description: "บริหารจัดการคลังสินค้า",
        path: "/warehouse",
        icon: Warehouse,
        color: "purple",
    },
    {
        name: "Accounting",
        description: "บัญชีและการเงิน",
        path: "/accounting",
        icon: Wallet,
        color: "green",
    },
    {
        name: "Human Resources",
        description: "บริหารทรัพยากรบุคคล",
        path: "/hr",
        icon: Users,
        color: "orange",
    },
    {
        name: "CRM",
        description: "ลูกค้าและโอกาสการขาย",
        path: "/sales",
        icon: ShoppingCart,
        color: "blue",
    },
    {
        name: "Purchasing",
        description: "จัดซื้อและติดตามสินค้า",
        path: "/purchasing",
        icon: Truck,
        color: "purple",
    },
    {
        name: "Email",
        description: "จัดการอีเมล",
        path: "/email",
        icon: Mail,
        color: "rose",
    },
    {
        name: "Communication",
        description: "สื่อสารภายในองค์กร",
        path: "/communication",
        icon: MessageSquare,
        color: "green",
    },
    {
        name: "Administration",
        description: "ผู้ใช้งานและสิทธิ์",
        path: "/administration",
        icon: ShieldCheck,
        color: "blue",
    },
    {
        name: "Reports",
        description: "รายงานและการวิเคราะห์",
        path: "/reports",
        icon: ChartColumn,
        color: "orange",
    },
    {
        name: "Settings",
        description: "การตั้งค่าระบบ",
        path: "/settings",
        icon: Settings,
        color: "slate",
    },
];

// =========================================
// HELPER FUNCTIONS
// =========================================

function numeric(value) {
    if (
        value === null ||
        value === undefined ||
        !["number", "string"].includes(typeof value) ||
        String(value).trim() === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
}

function formatNumber(value) {

    const number = numeric(value);

    if (number === null) return "—";

    return new Intl.NumberFormat("th-TH", {
        maximumFractionDigits: 2,
    }).format(number);
}

function formatMoney(value, currency) {

    const number = numeric(value);

    if (number === null) return "—";

    if (!currency) {
        return `${formatNumber(number)} (ไม่ระบุสกุลเงิน)`;
    }

    try {

        return new Intl.NumberFormat("th-TH", {
            style: "currency",
            currency,
        }).format(number);

    } catch {

        return `${formatNumber(number)} ${currency}`;

    }

}

function getStockStatus(product) {

    const quantity = numeric(product.StockQuantity);
    const minimum = numeric(product.MinimumStock);

    if (quantity === null) return "unknown";

    if (quantity <= 0) return "out";

    if (minimum === null || minimum < 0) {
        return "unknown";
    }

    return quantity <= minimum ? "low" : "good";

}

function initialData() {

    return Object.fromEntries(
        Object.keys(sources).map((key) => [
            key,
            {
                status: "loading",
                data: null,
            },
        ])
    );

}

// =========================================
// API REQUEST
// =========================================

async function readSource(source, signal) {

    const response = await fetch(
        `${API_BASE}${source.path}`,
        {
            credentials: "include",
            cache: "no-store",
            headers: {
                Accept: "application/json",
            },
            signal,
        }
    );

    if (!response.ok) {

        const error = new Error(
            `HTTP ${response.status}`
        );

        error.status = response.status;

        throw error;

    }

    const result = await response.json();

    const data = source.root
        ? result
        : result.data;

    if (
        !result.success ||
        !data ||
        (source.array
            ? !Array.isArray(data)
            : typeof data !== "object" || Array.isArray(data))
    ) {
        throw new Error("Invalid response");
    }

    return data;

}

// =========================================
// STATUS COMPONENT
// =========================================

function Status({ item }) {

    const labels = {
        loading: "กำลังโหลด",
        ready: "เชื่อมต่อแล้ว",
        denied: "ไม่มีสิทธิ์หรือเซสชันไม่พร้อม",
        error: "โหลดข้อมูลไม่ได้",
    };

    return (

        <span className={`db-status ${item.status}`}>
            <i />
            {labels[item.status]}
        </span>

    );

}

// =========================================
// EMPTY STATE
// =========================================

function Empty({ item, text = "ยังไม่มีข้อมูล" }) {

    const messages = {
        loading: "กำลังโหลดข้อมูล...",
        ready: text,
        denied: "บัญชีนี้ยังไม่สามารถเข้าถึง API ได้",
        error: "ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่",
    };

    return (

        <div className="db-empty">
            {messages[item.status]}
        </div>

    );

}

// =========================================
// KPI CARD
// =========================================

function Metric({
    icon: Icon,
    label,
    value,
    color,
    detail,
    to,
}) {

    return (

        <Link to={to} className="db-metric">

            <div className="db-metric-top">

                <span className={`db-icon ${color}`}>
                    <Icon size={22} />
                </span>

                <ArrowRight
                    size={17}
                    className="db-arrow"
                />

            </div>

            <span className="db-metric-label">
                {label}
            </span>

            <strong>{value}</strong>

            <small>{detail}</small>

        </Link>

    );

}

// =========================================
// DASHBOARD PANEL
// =========================================

function Panel({
    title,
    detail,
    action,
    children,
}) {

    return (

        <section className="db-panel">

            <header className="db-panel-head">

                <div>
                    <h2>{title}</h2>
                    {detail && <p>{detail}</p>}
                </div>

                {action}

            </header>

            {children}

        </section>

    );

}

// =========================================
// BAR CHART
// =========================================

function BarList({
    rows,
    max,
    color = "blue",
}) {

    return (

        <div className="db-bars">

            {rows.map((row, index) => (

                <div
                    className="db-bar-row"
                    key={row.key ?? index}
                >

                    <div className="db-bar-label">

                        <span>{row.label}</span>

                        <strong>
                            {formatNumber(row.value)}
                        </strong>

                    </div>

                    <div className="db-track">

                        <span
                            className={row.color || color}
                            style={{
                                width: `${
                                    max > 0
                                        ? Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                (row.value / max) * 100
                                            )
                                        )
                                        : 0
                                }%`,
                            }}
                        />

                    </div>

                </div>

            ))}

        </div>

    );

}

// =========================================
// DASHBOARD MAIN
// =========================================

export default function Dashboard() {

    const [data, setData] = useState(initialData);

    const [refreshKey, setRefreshKey] = useState(0);

    const [updated, setUpdated] = useState(null);

    // =====================================
    // LOAD ALL AVAILABLE API DATA
    // =====================================

    useEffect(() => {

        const controller = new AbortController();

        let mounted = true;

        setData(initialData());
        setUpdated(null);

        const timer = setTimeout(() => {
            controller.abort();
        }, 15000);

        Promise.all(

            Object.entries(sources).map(
                async ([key, source]) => {

                    try {

                        const result = await readSource(
                            source,
                            controller.signal
                        );

                        if (mounted) {

                            setData((previous) => ({
                                ...previous,
                                [key]: {
                                    status: "ready",
                                    data: result,
                                },
                            }));

                        }

                    } catch (error) {

                        if (mounted) {

                            setData((previous) => ({
                                ...previous,
                                [key]: {
                                    status: [401, 403].includes(
                                        error.status
                                    )
                                        ? "denied"
                                        : "error",

                                    data: null,
                                },
                            }));

                        }

                    }

                }
            )

        ).then(() => {

            if (mounted) {
                setUpdated(new Date());
            }

        }).finally(() => {

            clearTimeout(timer);

        });

        return () => {

            mounted = false;

            clearTimeout(timer);

            controller.abort();

        };

    }, [refreshKey]);

    // =====================================
    // INVENTORY STATISTICS
    // =====================================

    const stock = useMemo(() => {

        const products = data.products.data;

        if (!products) return null;

        const counts = {
            good: 0,
            low: 0,
            out: 0,
            unknown: 0,
        };

        const categories = new Map();

        const attention = [];

        let active = 0;

        for (const product of products) {

            const state = getStockStatus(product);

            counts[state]++;

            const category = String(
                product.Category || "ไม่ระบุหมวดหมู่"
            );

            categories.set(
                category,
                (categories.get(category) || 0) + 1
            );

            if (product.IsActive === true) {
                active++;
            }

            if (state === "out" || state === "low") {

                attention.push({
                    ...product,
                    state,
                });

            }

        }

        attention.sort((a, b) => {

            const priority = {
                out: 0,
                low: 1,
            };

            return (
                priority[a.state] - priority[b.state] ||
                numeric(a.StockQuantity) -
                numeric(b.StockQuantity)
            );

        });

        return {

            total: products.length,

            counts,

            active,

            categoryCount: categories.size,

            attention,

            categories: [...categories]
                .map(([label, value]) => ({
                    label,
                    value,
                }))
                .sort((a, b) => b.value - a.value)
                .slice(0, 6),

        };

    }, [data.products.data]);

    // =====================================
    // CRM STATISTICS
    // =====================================

    const crm = data.crm.data;

    const pipeline = data.pipeline.data || [];

    const monthlyDeals =
        data.pipeline.status === "ready"
            ? pipeline.reduce(
                (sum, item) =>
                    sum + (numeric(item.total_deals) || 0),
                0
            )
            : null;

    const pipelineTotals = useMemo(() => {

        const totals = new Map();

        for (const item of data.pipeline.data || []) {

            const currency = String(
                item.currency_code || ""
            ).trim().toUpperCase();

            const amount = numeric(item.total_amount);

            if (amount === null) continue;

            totals.set(
                currency,
                (totals.get(currency) || 0) + amount
            );

        }

        return [...totals.entries()];

    }, [data.pipeline.data]);

    const leadSources = (data.leads.data || [])
        .map((item) => ({
            label: item.lead_source || "ไม่ระบุแหล่งที่มา",
            value: numeric(item.total_leads) || 0,
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

    const loading = Object.values(data).some(
        (item) => item.status === "loading"
    );

    // =====================================
    // PAGE RENDER
    // =====================================

    return (

        <div className="db-page">

            {/* HEADER */}

            <header className="db-heading">

                <div>

                    <h1>Dashboard</h1>

                    <p>
                        ภาพรวมสินค้า ลูกค้า การขาย
                        และแอปพลิเคชันภายในองค์กร
                    </p>

                </div>

                <div className="db-heading-actions">

                    <span className="db-date">

                        <CalendarDays size={17} />

                        {new Date().toLocaleDateString(
                            "th-TH",
                            { dateStyle: "long" }
                        )}

                    </span>

                    <button
                        type="button"
                        className="db-refresh"
                        disabled={loading}
                        onClick={() =>
                            setRefreshKey((value) => value + 1)
                        }
                    >

                        <RefreshCw
                            size={17}
                            className={
                                loading ? "db-spin" : ""
                            }
                        />

                        Refresh

                    </button>

                </div>

            </header>

            {/* SYSTEM STATUS */}

            <div className="db-health">

                <div>
                    <Activity size={18} />

                    <b>Backend API</b>

                    <Status item={data.health} />
                </div>

                <span>

                    {updated
                        ? `ตรวจสอบล่าสุด ${updated.toLocaleTimeString("th-TH")}`
                        : "กำลังตรวจสอบข้อมูล"}

                </span>

            </div>

            {/* KPI CARDS */}

            <div className="db-metrics">

                <Metric
                    icon={Package}
                    color="blue"
                    label="รายการสินค้า"
                    value={formatNumber(stock?.total)}
                    detail="ผลิตภัณฑ์ทั้งหมดในระบบ"
                    to="/inventory"
                />

                <Metric
                    icon={CircleAlert}
                    color="rose"
                    label="สินค้าหมด"
                    value={formatNumber(stock?.counts.out)}
                    detail="จำนวนคงเหลือไม่เกิน 0"
                    to="/inventory"
                />

                <Metric
                    icon={Boxes}
                    color="orange"
                    label="สินค้าใกล้หมด"
                    value={formatNumber(stock?.counts.low)}
                    detail="ถึงจุดสั่งซื้อ"
                    to="/inventory"
                />

                <Metric
                    icon={Handshake}
                    color="green"
                    label="Deals ทั้งหมด"
                    value={formatNumber(crm?.deals)}
                    detail="โอกาสทางการขาย"
                    to="/sales"
                />

            </div>

            {/* APPLICATION CENTER */}

            <div className="db-section-title">

                <h2>Enterprise Applications</h2>

                <span>เข้าสู่พื้นที่ทำงาน</span>

            </div>

            <div className="db-apps">

                {applications.map((app) => {

                    const Icon = app.icon;

                    return (

                        <Link
                            key={app.path}
                            to={app.path}
                            className="db-app"
                        >

                            <span className={`db-icon ${app.color}`}>
                                <Icon size={22} />
                            </span>

                            <div>

                                <strong>{app.name}</strong>

                                <small>{app.description}</small>

                            </div>

                            <ArrowRight
                                size={16}
                                className="db-arrow"
                            />

                        </Link>

                    );

                })}

            </div>

            {/* DASHBOARD CONTENT */}

            <div className="db-grid">

                {/* INVENTORY OVERVIEW */}

                <Panel
                    title="Inventory Overview"
                    detail="สถานะสินค้าและสต็อก"
                    action={
                        <Link
                            to="/inventory"
                            className="db-link"
                        >
                            ดูสินค้า <ArrowRight size={14} />
                        </Link>
                    }
                >

                    {stock ? (

                        <>

                            <div className="db-inline-stats">

                                <div>
                                    <small>Active Products</small>
                                    <strong>
                                        {formatNumber(stock.active)}
                                    </strong>
                                </div>

                                <div>
                                    <small>หมวดหมู่สินค้า</small>
                                    <strong>
                                        {formatNumber(stock.categoryCount)}
                                    </strong>
                                </div>

                            </div>

                            <BarList
                                max={stock.total}
                                rows={[
                                    {
                                        label: "สต็อกปกติ",
                                        value: stock.counts.good,
                                        color: "green",
                                    },
                                    {
                                        label: "ใกล้หมด",
                                        value: stock.counts.low,
                                        color: "orange",
                                    },
                                    {
                                        label: "หมดสต็อก",
                                        value: stock.counts.out,
                                        color: "rose",
                                    },
                                    {
                                        label: "ข้อมูลไม่ครบ",
                                        value: stock.counts.unknown,
                                        color: "slate",
                                    },
                                ]}
                            />

                        </>

                    ) : (

                        <Empty item={data.products} />

                    )}

                </Panel>

                {/* PRODUCT CATEGORIES */}

                <Panel
                    title="Product Categories"
                    detail="หมวดหมู่ที่มีรายการสินค้ามากที่สุด"
                    action={<Status item={data.products} />}
                >

                    {stock?.categories.length ? (

                        <BarList
                            rows={stock.categories}
                            max={stock.categories[0].value}
                        />

                    ) : (

                        <Empty item={data.products} />

                    )}

                </Panel>

                {/* CRM OVERVIEW */}

                <Panel
                    title="CRM Overview"
                    detail="ข้อมูลลูกค้าและการขาย"
                    action={
                        <Link to="/sales" className="db-link">
                            เปิด CRM <ArrowRight size={14} />
                        </Link>
                    }
                >

                    {data.crm.status === "ready" ? (

                        <div className="db-crm-stats">

                            {[
                                ["Accounts", crm?.accounts],
                                ["Contacts", crm?.contacts],
                                ["Leads", crm?.leads],
                                ["Vendors", crm?.vendors],
                            ].map(([label, value]) => (

                                <div key={label}>

                                    <span>{label}</span>

                                    <strong>
                                        {formatNumber(value)}
                                    </strong>

                                </div>

                            ))}

                        </div>

                    ) : (

                        <Empty item={data.crm} />

                    )}

                </Panel>

                {/* LEAD SOURCES */}

                <Panel
                    title="Lead Sources"
                    detail="แหล่งที่มาของ Leads สูงสุด 5 อันดับ"
                    action={<Status item={data.leads} />}
                >

                    {leadSources.length ? (

                        <BarList
                            rows={leadSources}
                            max={leadSources[0].value}
                            color="purple"
                        />

                    ) : (

                        <Empty item={data.leads} />

                    )}

                </Panel>

                {/* SALES PIPELINE */}

                <Panel
                    title="Sales Pipeline"
                    detail="โอกาสการขายตามวันที่ปิดในเดือนปัจจุบัน"
                    action={<Status item={data.pipeline} />}
                >

                    {data.pipeline.status === "ready" ? (

                        <>

                            <div className="db-inline-stats">

                                <div>
                                    <small>Monthly Deals</small>
                                    <strong>
                                        {formatNumber(monthlyDeals)}
                                    </strong>
                                </div>

                                {pipelineTotals.map(
                                    ([currency, amount]) => (

                                        <div key={currency || "unknown"}>

                                            <small>
                                                Pipeline {currency || "ไม่ระบุสกุลเงิน"}
                                            </small>

                                            <strong>
                                                {formatMoney(amount, currency)}
                                            </strong>

                                        </div>

                                    )
                                )}

                            </div>

                            {pipeline.length ? (

                                <div className="db-table-scroll">

                                    <table className="db-table">

                                        <thead>
                                            <tr>
                                                <th>Stage</th>
                                                <th>Deals</th>
                                                <th>Amount</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {pipeline.map((item, index) => (

                                                <tr key={index}>

                                                    <td>{item.stage || "—"}</td>

                                                    <td>
                                                        {formatNumber(item.total_deals)}
                                                    </td>

                                                    <td>
                                                        {formatMoney(
                                                            item.total_amount,
                                                            item.currency_code
                                                        )}
                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <Empty item={data.pipeline} />

                            )}

                        </>

                    ) : (

                        <Empty item={data.pipeline} />

                    )}

                </Panel>

                {/* SYSTEM CONNECTIONS */}

                <Panel
                    title="Data Connections"
                    detail="สถานะการเชื่อมต่อแหล่งข้อมูล"
                >

                    <div className="db-connections">

                        {[
                            ["Backend API", "health"],
                            ["Inventory API", "products"],
                            ["CRM Overview", "crm"],
                            ["Sales Pipeline", "pipeline"],
                            ["Lead Sources", "leads"],
                        ].map(([name, key]) => (

                            <div key={key}>

                                <span>{name}</span>

                                <Status item={data[key]} />

                            </div>

                        ))}

                    </div>

                    <p className="db-note">
                        แอปอื่นยังไม่มี API สำหรับแสดงข้อมูลสรุป
                        ใน Dashboard
                    </p>

                </Panel>

            </div>

            {/* STOCK ATTENTION */}

            <Panel
                title="Stock Attention"
                detail="สินค้าหมดและสินค้าใกล้หมดที่ควรตรวจสอบ"
                action={
                    <Link
                        to="/inventory"
                        className="db-link"
                    >
                        ดูทั้งหมด <ArrowRight size={14} />
                    </Link>
                }
            >

                {stock?.attention.length ? (

                    <div className="db-table-scroll">

                        <table className="db-table">

                            <thead>

                                <tr>
                                    <th>SKU</th>
                                    <th>Product Name</th>
                                    <th>Stock Quantity</th>
                                    <th>Minimum Stock</th>
                                    <th>Status</th>
                                </tr>

                            </thead>

                            <tbody>

                                {stock.attention
                                    .slice(0, 8)
                                    .map((product, index) => (

                                        <tr key={product.ROWID ?? index}>

                                            <td>{product.SKU || "—"}</td>

                                            <td>{product.ProductName || "—"}</td>

                                            <td>
                                                {formatNumber(product.StockQuantity)}
                                            </td>

                                            <td>
                                                {formatNumber(product.MinimumStock)}
                                            </td>

                                            <td>

                                                <span
                                                    className={`db-tag ${product.state}`}
                                                >

                                                    {product.state === "out"
                                                        ? "หมดสต็อก"
                                                        : "ใกล้หมด"}

                                                </span>

                                            </td>

                                        </tr>

                                    ))}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    <Empty
                        item={data.products}
                        text="ไม่พบสินค้าหมดหรือใกล้หมดจากข้อมูลที่มี"
                    />

                )}

                {stock?.counts.unknown > 0 && (

                    <p className="db-note">
                        มี {formatNumber(stock.counts.unknown)} รายการ
                        ที่ข้อมูลสต็อกหรือจุดสั่งซื้อไม่ครบ
                        จึงไม่นับรวมเป็นสินค้าหมดหรือใกล้หมด
                    </p>

                )}

            </Panel>

        </div>

    );

}