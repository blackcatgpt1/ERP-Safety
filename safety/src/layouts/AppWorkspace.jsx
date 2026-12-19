import { useState } from "react";
import { Link } from "react-router-dom";

import {
    ArrowLeft,
    ChevronRight,
    Search,
    PanelLeftClose,
    PanelLeftOpen,
    LayoutGrid,
} from "lucide-react";

import UserProfile from "../components/profile/UserProfile";

import "./AppWorkspace.css";

export default function AppWorkspace({
    title,
    description,
    icon: AppIcon = LayoutGrid,
    items = [],
    groups,
    active,
    onNavigate,
    children,
}) {

    const [collapsed, setCollapsed] = useState(false);
    const [search, setSearch] = useState("");

    const menuGroups = groups || [
        {
            name: `${title} WORKSPACE`,
            items,
        },
    ];

    const allItems = menuGroups.flatMap(
        (group) => group.items
    );

    const activeItem = allItems.find(
        (item) => item.id === active
    );

    const keyword = search.trim().toLowerCase();

    return (

        <div className={`appw-layout ${collapsed ? "collapsed" : ""}`}>

            {/* SIDEBAR */}

            <aside className="appw-sidebar">

                <div className="appw-brand">

                    <div className="appw-logo">
                        <AppIcon size={25} />
                    </div>

                    <div className="appw-brand-text">
                        <h2>{title}</h2>
                        <small>{description}</small>
                    </div>

                </div>

                <button
                    type="button"
                    className="appw-collapse"
                    onClick={() => {
                        setCollapsed(!collapsed);
                        setSearch("");
                    }}
                    aria-label={collapsed ? "Expand menu" : "Collapse menu"}
                    aria-expanded={!collapsed}
                >

                    {collapsed ? (
                        <PanelLeftOpen size={19} />
                    ) : (
                        <>
                            <PanelLeftClose size={19} />
                            <span>Collapse menu</span>
                        </>
                    )}

                </button>

                <div className="appw-search">

                    <Search size={18} />

                    <input
                        type="search"
                        placeholder="ค้นหาเมนู..."
                        aria-label="Search menu"
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                {/* APPLICATION MENU */}

                <nav className="appw-navigation">

                    {menuGroups.map((group) => {

                        const filteredItems = group.items.filter(
                            (item) =>
                                item.name.toLowerCase().includes(keyword) ||
                                group.name.toLowerCase().includes(keyword)
                        );

                        if (!filteredItems.length) return null;

                        return (

                            <div
                                className="appw-group"
                                key={group.name}
                            >

                                <div className="appw-group-title">
                                    {group.name}
                                </div>

                                {filteredItems.map((item) => {

                                    const Icon = item.icon || LayoutGrid;

                                    return (

                                        <button
                                            type="button"
                                            key={item.id}
                                            title={item.name}
                                            aria-label={item.name}
                                            aria-current={
                                                active === item.id
                                                    ? "page"
                                                    : undefined
                                            }
                                            className={`appw-menu-item ${
                                                active === item.id
                                                    ? "active"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                onNavigate?.(item.id)
                                            }
                                        >

                                            <Icon size={19} />

                                            <span>{item.name}</span>

                                            {!!item.badge && (
                                                <b>{item.badge}</b>
                                            )}

                                        </button>

                                    );

                                })}

                            </div>

                        );

                    })}

                </nav>

                {/* BACK TO ERP */}

                <div className="appw-sidebar-footer">

                    <Link
                        to="/"
                        className="appw-back"
                        title="กลับ Safety ERP"
                    >
                        <ArrowLeft size={19} />
                        <span>กลับ Safety ERP</span>
                    </Link>

                </div>

            </aside>

            {/* WORKSPACE */}

            <div className="appw-workspace">

                <header className="appw-topbar">

                    <div className="appw-breadcrumb">

                        <Link to="/">Safety ERP</Link>

                        <ChevronRight size={15} />

                        <span>{title}</span>

                        {activeItem && (
                            <>
                                <ChevronRight size={15} />
                                <strong>{activeItem.name}</strong>
                            </>
                        )}

                    </div>

                    <div className="appw-topbar-right">

                        <span className="appw-environment">
                            Development
                        </span>

                        <UserProfile />

                    </div>

                </header>

                <main className="appw-content">

                    {children}

                </main>

            </div>

        </div>

    );

}