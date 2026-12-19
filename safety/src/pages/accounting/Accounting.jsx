import AppWorkspace from "../../layouts/AppWorkspace";
import { useState } from "react";

import {
    Wallet,
    LayoutDashboard,
    ArrowDownLeft,
    ArrowUpRight,
    Receipt,
    FileText,
    BookOpen,
    Landmark,
    ChartColumn,
    CreditCard,
    Inbox,
    ChevronRight,
} from "lucide-react";

import "./Accounting.css";

const menus = [
    {
        id: "overview",
        name: "Overview",
        icon: LayoutDashboard
    },
    {
        id: "invoices",
        name: "Invoices",
        icon: FileText
    },
    {
        id: "receivable",
        name: "Accounts Receivable",
        icon: ArrowDownLeft
    },
    {
        id: "payable",
        name: "Accounts Payable",
        icon: ArrowUpRight
    },
    {
        id: "expenses",
        name: "Expenses",
        icon: Receipt
    },
    {
        id: "payments",
        name: "Payments",
        icon: CreditCard
    },
    {
        id: "accounts",
        name: "Chart of Accounts",
        icon: Landmark
    },
    {
        id: "journal",
        name: "Journal Entries",
        icon: BookOpen
    },
    {
        id: "reports",
        name: "Financial Reports",
        icon: ChartColumn
    },
];

const statistics = [
    {
        label: "Revenue",
        description: "รายได้ประจำงวด",
        icon: ArrowDownLeft,
        color: "green",
    },
    {
        label: "Expenses",
        description: "ค่าใช้จ่ายประจำงวด",
        icon: ArrowUpRight,
        color: "red",
    },
    {
        label: "Accounts Receivable",
        description: "ยอดลูกหนี้คงค้าง",
        icon: Wallet,
        color: "blue",
    },
    {
        label: "Accounts Payable",
        description: "ยอดเจ้าหนี้คงค้าง",
        icon: Receipt,
        color: "orange",
    },
];

const pageColumns = {
    invoices: [
        "Invoice No.",
        "Customer",
        "Issue Date",
        "Due Date",
        "Amount",
        "Status",
    ],

    receivable: [
        "Customer",
        "Reference",
        "Due Date",
        "Total Amount",
        "Outstanding",
        "Status",
    ],

    payable: [
        "Vendor",
        "Reference",
        "Due Date",
        "Total Amount",
        "Outstanding",
        "Status",
    ],

    expenses: [
        "Date",
        "Reference",
        "Category",
        "Description",
        "Amount",
        "Status",
    ],

    payments: [
        "Payment No.",
        "Date",
        "Type",
        "Payment Method",
        "Amount",
        "Status",
    ],

    accounts: [
        "Account Code",
        "Account Name",
        "Account Type",
        "Balance",
        "Status",
    ],

    journal: [
        "Journal No.",
        "Date",
        "Description",
        "Debit",
        "Credit",
        "Status",
    ],

    reports: [
        "Report Name",
        "Period",
        "Status",
    ],
};

export default function AccountingPage() {

    const [activePage, setActivePage] =
        useState("overview");

    const currentPage = menus.find(
        (menu) => menu.id === activePage
    );

    return (

        <AppWorkspace title="Safety Accounting" description="Financial Management" icon={Wallet} items={menus} active={activePage} onNavigate={setActivePage}>
    <section className="acc-page">

            {/* Header */}

            <div className="acc-header">

                <div className="acc-header-icon">
                    <Wallet size={28} />
                </div>

                <div>
                    <h1>Accounting Management</h1>

                    <p>
                        ระบบจัดการบัญชีและการเงินขององค์กร
                    </p>
                </div>

            </div>

            {/* Navigation */}

            <nav
                className="acc-navigation"
                aria-label="Accounting navigation"
            >

                {menus.map((menu) => {

                    const Icon = menu.icon;

                    return (

                        <button
                            key={menu.id}
                            className={
                                activePage === menu.id
                                    ? "acc-nav-button active"
                                    : "acc-nav-button"
                            }
                            aria-pressed={activePage === menu.id}
                            onClick={() =>
                                setActivePage(menu.id)
                            }
                        >

                            <Icon size={17} />

                            {menu.name}

                        </button>

                    );

                })}

            </nav>

            <div className="acc-notice" role="status">
                ยังไม่ได้เชื่อมต่อฐานข้อมูลบัญชี
            </div>

            {/* Overview */}

            {activePage === "overview" ? (

                <>

                    <div className="acc-stats">

                        {statistics.map((stat) => {

                            const Icon = stat.icon;

                            return (

                                <div
                                    className="acc-stat-card"
                                    key={stat.label}
                                >

                                    <div
                                        className={`acc-stat-icon ${stat.color}`}
                                    >
                                        <Icon size={23} />
                                    </div>

                                    <div className="acc-stat-content">

                                        <span>{stat.label}</span>

                                        <h2>—</h2>

                                        <small>
                                            {stat.description}
                                        </small>

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                    {/* Accounting Operations */}

                    <div className="acc-panel">

                        <div className="acc-panel-header">
                            <h3>Accounting Operations</h3>
                        </div>

                        <div className="acc-operations">

                            {menus.slice(1).map((menu) => {

                                const Icon = menu.icon;

                                return (

                                    <button
                                        className="acc-operation-card"
                                        key={menu.id}
                                        onClick={() =>
                                            setActivePage(menu.id)
                                        }
                                    >

                                        <div className="acc-operation-icon">
                                            <Icon size={23} />
                                        </div>

                                        <span>{menu.name}</span>

                                        <ChevronRight
                                            size={16}
                                            className="acc-arrow"
                                        />

                                    </button>

                                );

                            })}

                        </div>

                    </div>

                    {/* Financial Overview */}

                    <div className="acc-overview-grid">

                        <div className="acc-panel">

                            <div className="acc-panel-header">
                                <h3>Cash Flow</h3>
                            </div>

                            <div className="acc-empty">

                                <ChartColumn
                                    size={42}
                                    strokeWidth={1.4}
                                />

                                <h4>No financial data available</h4>

                                <p>
                                    ข้อมูลจะแสดงเมื่อเชื่อมต่อ
                                    ระบบบัญชีเรียบร้อยแล้ว
                                </p>

                            </div>

                        </div>

                        <div className="acc-panel">

                            <div className="acc-panel-header">
                                <h3>Recent Transactions</h3>
                            </div>

                            <div className="acc-empty">

                                <Inbox
                                    size={42}
                                    strokeWidth={1.4}
                                />

                                <h4>No transactions available</h4>

                                <p>
                                    ยังไม่มีข้อมูลรายการบัญชี
                                    ให้แสดง
                                </p>

                            </div>

                        </div>

                    </div>

                </>

            ) : (

                /* Accounting Subpages */

                <div className="acc-panel">

                    <div className="acc-panel-header">

                        <h3>{currentPage?.name}</h3>

                        <button
                            className="acc-back-button"
                            onClick={() =>
                                setActivePage("overview")
                            }
                        >
                            Back to Overview
                        </button>

                    </div>

                    <div className="acc-table-wrapper">

                        <table className="acc-table">

                            <thead>

                                <tr>

                                    {pageColumns[activePage]?.map(
                                        (column) => (

                                            <th key={column}>
                                                {column}
                                            </th>

                                        )
                                    )}

                                </tr>

                            </thead>

                            <tbody>

                                <tr>

                                    <td
                                        colSpan={
                                            pageColumns[activePage]?.length
                                        }
                                    >

                                        <div className="acc-empty">

                                            <FileText
                                                size={38}
                                                strokeWidth={1.4}
                                            />

                                            <h4>
                                                No records available
                                            </h4>

                                            <p>
                                                Waiting for API connection.
                                            </p>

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