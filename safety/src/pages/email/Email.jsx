import AppWorkspace from "../../layouts/AppWorkspace";

import { useState } from "react";


import {
    Mail,
    Inbox,
    Star,
    Send,
    FileText,
    Clock,
    Archive,
    Trash2,
    ShieldAlert,
    Users,
    Settings,
    Plus,
    Search,
    RefreshCw,
    MoreHorizontal,
    Reply,
    Forward,
    X,
    Paperclip,
    ChevronLeft,
    ChevronRight,
    Tag,
    Bookmark,
    AlertCircle,
    PenLine,
    LayoutTemplate,
    MailPlus,
    CheckCircle2,
    Info,
} from "lucide-react";

import "./Email.css";

/* =========================================
   EMAIL NAVIGATION
========================================= */

const mailboxMenus = [
    { id: "inbox", name: "Inbox", icon: Inbox },
    { id: "starred", name: "Starred", icon: Star },
    { id: "important", name: "Important", icon: Bookmark },
    { id: "sent", name: "Sent", icon: Send },
    { id: "drafts", name: "Drafts", icon: FileText },
    { id: "scheduled", name: "Scheduled", icon: Clock },
    { id: "outbox", name: "Outbox", icon: MailPlus },
    { id: "archive", name: "Archive", icon: Archive },
    { id: "spam", name: "Spam", icon: ShieldAlert },
    { id: "trash", name: "Trash", icon: Trash2 },
];

const managementMenus = [
    { id: "contacts", name: "Contacts", icon: Users },
    { id: "templates", name: "Templates", icon: LayoutTemplate },
    { id: "labels", name: "Labels", icon: Tag },
    { id: "signatures", name: "Signatures", icon: PenLine },
    { id: "accounts", name: "Email Accounts", icon: Mail },
    { id: "settings", name: "Email Settings", icon: Settings },
];

const initialCompose = {
    id: null,
    to: "",
    cc: "",
    bcc: "",
    subject: "",
    body: "",
    attachments: [],
};

const initialSettings = {
    displayName: "Safety ERP",
    signature: "",
    autoMarkRead: true,
    notifications: true,
    showPreview: true,
    emailsPerPage: "25",
};

/* =========================================
   MAIN COMPONENT
========================================= */

export default function EmailPage() {

    const [activePage, setActivePage] = useState("inbox");
    const [emails, setEmails] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [checkedIds, setCheckedIds] = useState([]);
    const [search, setSearch] = useState("");
    const [composeOpen, setComposeOpen] = useState(false);
    const [compose, setCompose] = useState(initialCompose);
    const [showCC, setShowCC] = useState(false);
    const [showBCC, setShowBCC] = useState(false);
    const [showMore, setShowMore] = useState(false);
    const [message, setMessage] = useState("");
    const [settings, setSettings] = useState(initialSettings);
    const [page, setPage] = useState(1);
    const [sending, setSending] = useState(false);

    const selected = emails.find(
        (email) => email.id === selectedId
    );

    const activeMenu = [
        ...mailboxMenus,
        ...managementMenus,
    ].find((menu) => menu.id === activePage);

    const isMailbox = mailboxMenus.some(
        (menu) => menu.id === activePage
    );

    const unreadCount = emails.filter(
        (email) => email.folder === "inbox" && !email.read
    ).length;

    const draftCount = emails.filter(
        (email) => email.folder === "drafts"
    ).length;

    /* =========================================
       FILTER EMAILS
    ========================================= */

    const filteredEmails = emails.filter((email) => {

        let matchesFolder = false;

        if (activePage === "starred") {
            matchesFolder =
                email.starred &&
                !["trash", "spam"].includes(email.folder);
        } else if (activePage === "important") {
            matchesFolder =
                email.important &&
                !["trash", "spam"].includes(email.folder);
        } else {
            matchesFolder = email.folder === activePage;
        }

        const text = [
            email.from,
            email.to,
            email.subject,
            email.body,
        ].join(" ").toLowerCase();

        return (
            matchesFolder &&
            text.includes(search.trim().toLowerCase())
        );

    });

    const pageSize = Number(settings.emailsPerPage);
    const totalPages = Math.max(
        1,
        Math.ceil(filteredEmails.length / pageSize)
    );

    const currentPage = Math.min(page, totalPages);

    const visibleEmails = filteredEmails.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    /* =========================================
       NAVIGATION
    ========================================= */

    function navigateTo(id) {
        setActivePage(id);
        setSelectedId(null);
        setCheckedIds([]);
        setSearch("");
        setPage(1);
        setShowMore(false);
    }

    function notify(text) {
        setMessage(text);
    }

    /* =========================================
       COMPOSE EMAIL
    ========================================= */

    function openCompose() {

        setCompose({
            ...initialCompose,
            attachments: [],
            body: settings.signature
                ? `\n\n${settings.signature}`
                : "",
        });

        setShowCC(false);
        setShowBCC(false);
        setComposeOpen(true);

    }

    function updateCompose(key, value) {

        setCompose((previous) => ({
            ...previous,
            [key]: value,
        }));

    }

    function closeCompose() {
        setComposeOpen(false);
        setCompose(initialCompose);
    }

    function addAttachments(event) {

        const files = Array.from(event.target.files || []);

        setCompose((previous) => ({
            ...previous,
            attachments: [
                ...previous.attachments,
                ...files.map((file) => ({
                    id: crypto.randomUUID(),
                    name: file.name,
                    size: file.size,
                })),
            ],
        }));

        event.target.value = "";

    }

    function removeAttachment(id) {

        setCompose((previous) => ({
            ...previous,
            attachments: previous.attachments.filter(
                (file) => file.id !== id
            ),
        }));

    }

    function saveEmail(folder) {

        const email = {
            ...compose,
            id: compose.id || crypto.randomUUID(),
            from: settings.displayName || "Safety ERP",
            subject: compose.subject.trim(),
            date: new Date().toISOString(),
            folder,
            read: true,
            starred: false,
            important: false,
        };

        setEmails((previous) => [
            email,
            ...previous.filter((item) => item.id !== email.id),
        ]);

        closeCompose();

    }

    function saveDraft() {

        saveEmail("drafts");

        notify(
            "บันทึกอีเมลฉบับร่างในหน่วยความจำแล้ว"
        );

        navigateTo("drafts");

    }

    async function sendEmail(event) {

    event.preventDefault();

    if (sending) return;

    if (!compose.to.trim()) {
        notify("กรุณาระบุอีเมลผู้รับ");
        return;
    }

    const recipients = [
        compose.to,
        compose.cc,
        compose.bcc,
    ]
        .flatMap((value) => (value || "").split(/[,;]/))
        .map((value) => value.trim())
        .filter(Boolean);

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (recipients.some((value) => !validEmail.test(value))) {
        notify("กรุณาตรวจสอบรูปแบบอีเมลผู้รับ");
        return;
    }

    if (compose.attachments?.length) {
        notify("ระบบยังไม่รองรับการส่งไฟล์แนบ");
        return;
    }

    setSending(true);

    try {

        const response = await fetch(
            "/server/erp_api/mail/send",
            {
                method: "POST",

                credentials: "include",

                headers: {
                    "Content-Type": "application/json",
                },

                body: JSON.stringify({
                    to: compose.to,
                    cc: compose.cc || "",
                    bcc: compose.bcc || "",
                    subject: compose.subject || "",
                    body: compose.body || "",
                }),
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            notify(
                result.message ||
                "ไม่สามารถส่งอีเมลได้"
            );

            return;
        }

        if (result.warning) {
            closeCompose();
            notify(result.warning);
            return;
        }

        closeCompose();

        navigateTo("sent");

        notify("ระบบรับคำขอส่งอีเมลสำเร็จแล้ว");

        try {

            const mailResponse = await fetch(
                "/server/erp_api/mail/messages",
                {
                    credentials: "include",
                    cache: "no-store",
                }
            );

            const mailResult = await mailResponse.json();

            if (
                mailResponse.ok &&
                mailResult.success &&
                Array.isArray(mailResult.data)
            ) {
                setEmails(
                    mailResult.data.map((email) => ({
                        ...email,
                        attachments: email.attachments || [],
                    }))
                );
            } else {
                notify("ส่งอีเมลแล้ว แต่โหลดประวัติไม่สำเร็จ");
            }

        } catch {
            notify("ส่งอีเมลแล้ว แต่โหลดประวัติไม่สำเร็จ");
        }

    } catch (error) {

        console.error("Send email error:", error);

        notify(
            "ไม่สามารถยืนยันผลการส่งได้ กรุณาตรวจสอบ Resend ก่อนส่งซ้ำ"
        );

    } finally {

        setSending(false);

    }

}

    /* =========================================
       EMAIL ACTIONS
    ========================================= */

    function openEmail(email) {

        if (email.folder === "drafts") {

            setCompose({
                id: email.id,
                to: email.to,
                cc: email.cc || "",
                bcc: email.bcc || "",
                subject: email.subject,
                body: email.body,
                attachments: email.attachments || [],
            });

            setShowCC(Boolean(email.cc));
            setShowBCC(Boolean(email.bcc));
            setComposeOpen(true);

            return;

        }

        setSelectedId(email.id);
        setShowMore(false);

        if (settings.autoMarkRead) {

            setEmails((previous) =>
                previous.map((item) =>
                    item.id === email.id
                        ? { ...item, read: true }
                        : item
                )
            );

        }

    }

    function toggleStar(id) {

        setEmails((previous) =>
            previous.map((email) =>
                email.id === id
                    ? { ...email, starred: !email.starred }
                    : email
            )
        );

    }

    function toggleImportant(id) {

        setEmails((previous) =>
            previous.map((email) =>
                email.id === id
                    ? { ...email, important: !email.important }
                    : email
            )
        );

    }

    function toggleRead(id) {

        setEmails((previous) =>
            previous.map((email) =>
                email.id === id
                    ? { ...email, read: !email.read }
                    : email
            )
        );

        setShowMore(false);

    }

    function toggleChecked(id) {

        setCheckedIds((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );

    }

    function toggleAll() {

        const ids = visibleEmails.map((email) => email.id);

        const allChecked =
            ids.length > 0 &&
            ids.every((id) => checkedIds.includes(id));

        setCheckedIds((previous) =>
            allChecked
                ? previous.filter((id) => !ids.includes(id))
                : [...new Set([...previous, ...ids])]
        );

    }

    function moveEmails(ids, folder) {

        if (!ids.length) return;

        setEmails((previous) =>
            previous.map((email) =>
                ids.includes(email.id)
                    ? {
                        ...email,
                        previousFolder: email.folder,
                        folder,
                    }
                    : email
            )
        );

        setCheckedIds([]);
        setSelectedId(null);
        setShowMore(false);

        notify(`ย้าย ${ids.length} รายการไปยัง ${folder}`);

    }

    function restoreEmail(email) {

        setEmails((previous) =>
            previous.map((item) =>
                item.id === email.id
                    ? {
                        ...item,
                        folder: ["trash", "spam"].includes(
                            item.previousFolder
                        )
                            ? "inbox"
                            : item.previousFolder || "inbox",
                    }
                    : item
            )
        );

        setSelectedId(null);
        notify("กู้คืนอีเมลแล้ว");

    }

    function deletePermanently(ids) {

        if (!ids.length) return;

        if (!window.confirm("ต้องการลบรายการนี้ถาวรหรือไม่?")) {
            return;
        }

        setEmails((previous) =>
            previous.filter(
                (email) =>
                    !ids.includes(email.id) ||
                    email.folder !== "trash"
            )
        );

        setCheckedIds([]);
        setSelectedId(null);

        notify("ลบรายการในถังขยะแล้ว");

    }

    /* =========================================
       REPLY / FORWARD
    ========================================= */

    function replyEmail(email) {

        setCompose({
            ...initialCompose,
            to: email.folder === "inbox"
                ? email.from
                : email.to,
            subject: email.subject.startsWith("Re:")
                ? email.subject
                : `Re: ${email.subject}`,
            body:
                "\n\n------------------------------\n" +
                `From: ${email.from}\n` +
                `Subject: ${email.subject}\n\n` +
                email.body,
        });

        setShowCC(false);
        setShowBCC(false);
        setComposeOpen(true);

    }

    function forwardEmail(email) {

        setCompose({
            ...initialCompose,
            subject: email.subject.startsWith("Fwd:")
                ? email.subject
                : `Fwd: ${email.subject}`,
            body:
                "\n\n---------- Forwarded message ----------\n" +
                `From: ${email.from}\n` +
                `Subject: ${email.subject}\n\n` +
                email.body,
        });

        setShowCC(false);
        setShowBCC(false);
        setComposeOpen(true);

    }

    function formatDate(date) {

        return new Date(date).toLocaleString("th-TH", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    }

    /* =========================================
       EMAIL SETTINGS
    ========================================= */

    function renderSettings() {

        return (

            <div className="em-settings">

                <h2>Email Settings</h2>

                <p className="em-muted">
                    จัดการการแสดงผลและการตั้งค่าอีเมล
                </p>

                <div className="em-setting-card">

                    <h3>General Settings</h3>

                    <label className="em-setting-field">

                        Display Name

                        <input
                            value={settings.displayName}
                            onChange={(event) =>
                                setSettings({
                                    ...settings,
                                    displayName: event.target.value,
                                })
                            }
                        />

                    </label>

                    <label className="em-setting-field">

                        Emails Per Page

                        <select
                            value={settings.emailsPerPage}
                            onChange={(event) => {
                                setSettings({
                                    ...settings,
                                    emailsPerPage: event.target.value,
                                });
                                setPage(1);
                            }}
                        >
                            <option value="10">10 Emails</option>
                            <option value="25">25 Emails</option>
                            <option value="50">50 Emails</option>
                            <option value="100">100 Emails</option>
                        </select>

                    </label>

                </div>

                <div className="em-setting-card">

                    <h3>Mailbox Preferences</h3>

                    {[
                        [
                            "autoMarkRead",
                            "Automatically mark as read",
                            "ทำเครื่องหมายว่าอ่านแล้วเมื่อเปิดอีเมล",
                        ],
                        [
                            "notifications",
                            "Email Notifications (Preview)",
                            "เตรียมการตั้งค่าสำหรับระบบแจ้งเตือนในอนาคต",
                        ],
                        [
                            "showPreview",
                            "Show Message Preview",
                            "แสดงข้อความตัวอย่างในรายการอีเมล",
                        ],
                    ].map(([key, title, description]) => (

                        <div className="em-setting-row" key={key}>

                            <div>
                                <strong>{title}</strong>
                                <p>{description}</p>
                            </div>

                            <button
                                type="button"
                                role="switch"
                                aria-label={title}
                                aria-checked={settings[key]}
                                className={`em-switch ${
                                    settings[key] ? "active" : ""
                                }`}
                                onClick={() =>
                                    setSettings({
                                        ...settings,
                                        [key]: !settings[key],
                                    })
                                }
                            >
                                <span />
                            </button>

                        </div>

                    ))}

                </div>

                <button
                    className="em-primary"
                    onClick={() =>
                        notify("ใช้การตั้งค่าชั่วคราวแล้ว")
                    }
                >
                    <CheckCircle2 size={17} />
                    Apply Settings
                </button>

            </div>

        );

    }

    /* =========================================
       SIGNATURE
    ========================================= */

    function renderSignature() {

        return (

            <div className="em-settings">

                <h2>Email Signature</h2>

                <p className="em-muted">
                    กำหนดลายเซ็นสำหรับอีเมลใหม่
                </p>

                <div className="em-setting-card">

                    <label className="em-setting-field">

                        Signature

                        <textarea
                            rows={8}
                            value={settings.signature}
                            placeholder={
                                "Best regards,\nYour Name\nSafety ERP"
                            }
                            onChange={(event) =>
                                setSettings({
                                    ...settings,
                                    signature: event.target.value,
                                })
                            }
                        />

                    </label>

                    <button
                        className="em-primary"
                        onClick={() =>
                            notify("ใช้ลายเซ็นชั่วคราวแล้ว")
                        }
                    >
                        Apply Signature
                    </button>

                </div>

            </div>

        );

    }

    /* =========================================
       MANAGEMENT PLACEHOLDER
    ========================================= */

    function renderManagement() {

        if (activePage === "settings") {
            return renderSettings();
        }

        if (activePage === "signatures") {
            return renderSignature();
        }

        const Icon = activeMenu?.icon || Mail;

        return (

            <div className="em-management">

                <h2>{activeMenu?.name}</h2>

                <div className="em-empty">

                    <Icon size={55} strokeWidth={1.3} />

                    <h3>Pending Backend Integration</h3>

                    <p>
                        โมดูลนี้อยู่ระหว่างเตรียมเชื่อมต่อ Backend
                        และ PostgreSQL
                    </p>

                </div>

            </div>

        );

    }

    /* =========================================
       PAGE RENDER
    ========================================= */

    return (

        <AppWorkspace title="Safety Email" description="Email Management" icon={Mail} groups={[{ name: "MAILBOX", items: mailboxMenus.map(menu => ({ ...menu, badge: menu.id === "inbox" ? unreadCount : menu.id === "drafts" ? draftCount : 0 })) }, { name: "MANAGEMENT", items: managementMenus }]} active={activePage} onNavigate={navigateTo}>
    <section className="em-page">

            {/* HEADER */}

            <div className="em-header">

                <div className="em-heading">

                    <div className="em-header-icon">
                        <Mail size={28} />
                    </div>

                    <div>
                        <h1>Email Management</h1>
                        <p>
                            จัดการอีเมลและการสื่อสารภายในองค์กร
                        </p>
                    </div>

                </div>

                <button
                    className="em-primary"
                    onClick={openCompose}
                >
                    <Plus size={18} />
                    Compose Email
                </button>

            </div>

            <div className="em-notice">

                <Info size={18} />

                <span>
                    Development Mode — ยังไม่ได้เชื่อมต่อ
                    SMTP, IMAP และฐานข้อมูล
                    กรุณาใช้ข้อมูลทดสอบเท่านั้น
                </span>

            </div>

            {message && (

                <div className="em-feedback" role="status">

                    <Info size={18} />

                    <span>{message}</span>

                    <button
                        className="em-icon-button"
                        aria-label="Close message"
                        onClick={() => setMessage("")}
                    >
                        <X size={17} />
                    </button>

                </div>

            )}

            <div className="em-layout">

                {/* MAIL SIDEBAR */}

                <aside className="em-sidebar">

                    <button
                        className="em-compose-button"
                        onClick={openCompose}
                    >
                        <PenLine size={19} />
                        Compose
                    </button>

                    <div className="em-group-label">
                        MAILBOX
                    </div>

                    {mailboxMenus.map((menu) => {

                        const Icon = menu.icon;

                        return (

                            <button
                                key={menu.id}
                                className={`em-nav-item ${
                                    activePage === menu.id
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => navigateTo(menu.id)}
                            >

                                <Icon size={18} />

                                <span>{menu.name}</span>

                                {menu.id === "inbox" &&
                                    unreadCount > 0 && (
                                        <b>{unreadCount}</b>
                                    )}

                                {menu.id === "drafts" &&
                                    draftCount > 0 && (
                                        <b>{draftCount}</b>
                                    )}

                            </button>

                        );

                    })}

                    <div className="em-group-label">
                        MANAGEMENT
                    </div>

                    {managementMenus.map((menu) => {

                        const Icon = menu.icon;

                        return (

                            <button
                                key={menu.id}
                                className={`em-nav-item ${
                                    activePage === menu.id
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => navigateTo(menu.id)}
                            >
                                <Icon size={18} />
                                <span>{menu.name}</span>
                            </button>

                        );

                    })}

                    <div className="em-connection">

                        <span className="em-offline-dot" />

                        <div>
                            <strong>Not Connected</strong>
                            <small>Email Server Offline</small>
                        </div>

                    </div>

                </aside>

                {/* MAILBOX CONTENT */}

                {isMailbox ? (

                    <div className="em-workspace">

                        <div className="em-list-panel">

                            <div className="em-list-header">

                                <h2>{activeMenu?.name}</h2>

                                <span>
                                    {filteredEmails.length} Messages
                                </span>

                            </div>

                            <div className="em-search-wrapper">

                                <label className="em-search">

                                    <Search size={18} />

                                    <input
                                        placeholder="Search emails..."
                                        value={search}
                                        onChange={(event) => {
                                            setSearch(event.target.value);
                                            setPage(1);
                                        }}
                                    />

                                </label>

                            </div>

                            {/* TOOLBAR */}

                            <div className="em-toolbar">

                                <input
                                    type="checkbox"
                                    aria-label="Select all visible emails"
                                    checked={
                                        visibleEmails.length > 0 &&
                                        visibleEmails.every((email) =>
                                            checkedIds.includes(email.id)
                                        )
                                    }
                                    onChange={toggleAll}
                                />

                                <button
                                    className="em-icon-button"
                                    title="Refresh"
                                    aria-label="Refresh"
                                    onClick={() =>
                                        notify(
                                            "ยังไม่ได้เชื่อมต่อ Email Server"
                                        )
                                    }
                                >
                                    <RefreshCw size={17} />
                                </button>

                                <button
                                    className="em-icon-button"
                                    title="Archive"
                                    aria-label="Archive selected"
                                    disabled={!checkedIds.length}
                                    onClick={() =>
                                        moveEmails(checkedIds, "archive")
                                    }
                                >
                                    <Archive size={18} />
                                </button>

                                <button
                                    className="em-icon-button"
                                    title="Delete"
                                    aria-label="Delete selected"
                                    disabled={!checkedIds.length}
                                    onClick={() =>
                                        activePage === "trash"
                                            ? deletePermanently(checkedIds)
                                            : moveEmails(checkedIds, "trash")
                                    }
                                >
                                    <Trash2 size={18} />
                                </button>

                                <div className="em-pagination">

                                    <button
                                        className="em-icon-button"
                                        aria-label="Previous page"
                                        disabled={currentPage <= 1}
                                        onClick={() =>
                                            setPage(currentPage - 1)
                                        }
                                    >
                                        <ChevronLeft size={17} />
                                    </button>

                                    <small>
                                        {currentPage}/{totalPages}
                                    </small>

                                    <button
                                        className="em-icon-button"
                                        aria-label="Next page"
                                        disabled={currentPage >= totalPages}
                                        onClick={() =>
                                            setPage(currentPage + 1)
                                        }
                                    >
                                        <ChevronRight size={17} />
                                    </button>

                                </div>

                            </div>

                            {/* EMAIL LIST */}

                            <div className="em-email-list">

                                {visibleEmails.map((email) => (

                                    <div
                                        key={email.id}
                                        className={`em-email-row ${
                                            selectedId === email.id
                                                ? "selected"
                                                : ""
                                        } ${!email.read ? "unread" : ""}`}
                                    >

                                        <input
                                            type="checkbox"
                                            aria-label="Select email"
                                            checked={checkedIds.includes(
                                                email.id
                                            )}
                                            onChange={() =>
                                                toggleChecked(email.id)
                                            }
                                        />

                                        <button
                                            className={`em-star ${
                                                email.starred ? "active" : ""
                                            }`}
                                            aria-label="Toggle star"
                                            onClick={() =>
                                                toggleStar(email.id)
                                            }
                                        >
                                            <Star size={17} />
                                        </button>

                                        <button
                                            className="em-email-content"
                                            onClick={() => openEmail(email)}
                                        >

                                            <div className="em-email-top">

                                                <strong>
                                                    {email.folder === "inbox"
                                                        ? email.from
                                                        : email.to || "Draft"}
                                                </strong>

                                                <small>
                                                    {new Date(email.date)
                                                        .toLocaleDateString(
                                                            "th-TH"
                                                        )}
                                                </small>

                                            </div>

                                            <div className="em-subject">

                                                {email.subject || "(No subject)"}

                                                {email.attachments?.length > 0 && (
                                                    <Paperclip size={14} />
                                                )}

                                            </div>

                                            {settings.showPreview && (
                                                <p>{email.body || "No content"}</p>
                                            )}

                                        </button>

                                    </div>

                                ))}

                                {!visibleEmails.length && (

                                    <div className="em-empty">

                                        <Inbox
                                            size={52}
                                            strokeWidth={1.3}
                                        />

                                        <h3>No emails available</h3>

                                        <p>
                                            {search
                                                ? "ไม่พบอีเมลตามคำค้นหา"
                                                : "ยังไม่มีอีเมลในโฟลเดอร์นี้"}
                                        </p>

                                    </div>

                                )}

                            </div>

                        </div>

                        {/* EMAIL PREVIEW */}

                        <div className="em-preview">

                            {selected ? (

                                <>

                                    <div className="em-preview-toolbar">

                                        <button
                                            className="em-icon-button"
                                            aria-label="Close preview"
                                            onClick={() => setSelectedId(null)}
                                        >
                                            <ChevronLeft size={20} />
                                        </button>

                                        <button
                                            className="em-icon-button"
                                            aria-label="Archive email"
                                            onClick={() =>
                                                moveEmails(
                                                    [selected.id],
                                                    "archive"
                                                )
                                            }
                                        >
                                            <Archive size={19} />
                                        </button>

                                        <button
                                            className="em-icon-button"
                                            aria-label="Delete email"
                                            onClick={() =>
                                                selected.folder === "trash"
                                                    ? deletePermanently([
                                                        selected.id,
                                                    ])
                                                    : moveEmails(
                                                        [selected.id],
                                                        "trash"
                                                    )
                                            }
                                        >
                                            <Trash2 size={19} />
                                        </button>

                                        <div className="em-more-wrapper">

                                            <button
                                                className="em-icon-button"
                                                aria-label="More actions"
                                                onClick={() =>
                                                    setShowMore(!showMore)
                                                }
                                            >
                                                <MoreHorizontal size={21} />
                                            </button>

                                            {showMore && (

                                                <div className="em-dropdown">

                                                    <button
                                                        onClick={() =>
                                                            toggleRead(selected.id)
                                                        }
                                                    >
                                                        {selected.read
                                                            ? "Mark as unread"
                                                            : "Mark as read"}
                                                    </button>

                                                    <button
                                                        onClick={() => {
                                                            toggleImportant(
                                                                selected.id
                                                            );
                                                            setShowMore(false);
                                                        }}
                                                    >
                                                        {selected.important
                                                            ? "Remove important"
                                                            : "Mark as important"}
                                                    </button>

                                                    <button
                                                        onClick={() =>
                                                            moveEmails(
                                                                [selected.id],
                                                                "spam"
                                                            )
                                                        }
                                                    >
                                                        Move to Spam
                                                    </button>

                                                    {[
                                                        "trash",
                                                        "spam",
                                                        "archive",
                                                    ].includes(selected.folder) && (

                                                        <button
                                                            onClick={() =>
                                                                restoreEmail(
                                                                    selected
                                                                )
                                                            }
                                                        >
                                                            Restore Email
                                                        </button>

                                                    )}

                                                </div>

                                            )}

                                        </div>

                                    </div>

                                    <div className="em-preview-body">

                                        <h2>
                                            {selected.subject || "(No subject)"}
                                        </h2>

                                        <div className="em-sender">

                                            <div className="em-avatar">
                                                {(selected.from || "M")
                                                    .slice(0, 1)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="em-sender-info">

                                                <strong>{selected.from}</strong>

                                                <small>
                                                    To: {selected.to || "—"}
                                                </small>

                                                <small>
                                                    {formatDate(selected.date)}
                                                </small>

                                            </div>

                                            <button
                                                className={`em-star ${
                                                    selected.starred
                                                        ? "active"
                                                        : ""
                                                }`}
                                                aria-label="Toggle star"
                                                onClick={() =>
                                                    toggleStar(selected.id)
                                                }
                                            >
                                                <Star size={20} />
                                            </button>

                                        </div>

                                        {selected.folder === "outbox" && (

                                            <div className="em-notice">
                                                <AlertCircle size={17} />
                                                อีเมลยังไม่ได้ส่งจริง
                                            </div>

                                        )}

                                        <div className="em-message-body">
                                            {selected.body || "No message content"}
                                        </div>

                                        {selected.attachments?.length > 0 && (

                                            <div className="em-attachments">

                                                <h4>Attachments (Preview)</h4>

                                                {selected.attachments.map((file) => (

                                                    <div
                                                        className="em-attachment"
                                                        key={file.id}
                                                    >
                                                        <FileText size={23} />
                                                        <span>{file.name}</span>
                                                    </div>

                                                ))}

                                            </div>

                                        )}

                                        <div className="em-reply-actions">

                                            <button
                                                className="em-secondary"
                                                onClick={() =>
                                                    replyEmail(selected)
                                                }
                                            >
                                                <Reply size={18} />
                                                Reply
                                            </button>

                                            <button
                                                className="em-secondary"
                                                onClick={() =>
                                                    forwardEmail(selected)
                                                }
                                            >
                                                <Forward size={18} />
                                                Forward
                                            </button>

                                        </div>

                                    </div>

                                </>

                            ) : (

                                <div className="em-preview-empty">

                                    <div className="em-preview-icon">
                                        <Mail size={45} strokeWidth={1.3} />
                                    </div>

                                    <h3>Select an email to read</h3>

                                    <p>
                                        เลือกอีเมลจากรายการด้านซ้าย
                                        เพื่อแสดงรายละเอียด
                                    </p>

                                </div>

                            )}

                        </div>

                    </div>

                ) : (

                    renderManagement()

                )}

            </div>

            {/* COMPOSE MODAL */}

            {composeOpen && (

                <div className="em-compose-overlay">

                    <div
                        className="em-compose-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="em-compose-title"
                    >

                        <div className="em-compose-header">

                            <h3 id="em-compose-title">New Message</h3>

                            <button
                                className="em-icon-button"
                                aria-label="Close compose"
                                onClick={closeCompose}
                            >
                                <X size={20} />
                            </button>

                        </div>

                        <form onSubmit={sendEmail}>

                            <div className="em-compose-field">

                                <label htmlFor="em-to">To</label>

                                <input
                                    id="em-to"
                                    value={compose.to}
                                    placeholder="recipient@example.com"
                                    onChange={(event) =>
                                        updateCompose("to", event.target.value)
                                    }
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowCC(!showCC)}
                                >
                                    Cc
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowBCC(!showBCC)}
                                >
                                    Bcc
                                </button>

                            </div>

                            {showCC && (

                                <div className="em-compose-field">

                                    <label htmlFor="em-cc">Cc</label>

                                    <input
                                        id="em-cc"
                                        value={compose.cc}
                                        onChange={(event) =>
                                            updateCompose(
                                                "cc",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>

                            )}

                            {showBCC && (

                                <div className="em-compose-field">

                                    <label htmlFor="em-bcc">Bcc</label>

                                    <input
                                        id="em-bcc"
                                        value={compose.bcc}
                                        onChange={(event) =>
                                            updateCompose(
                                                "bcc",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>

                            )}

                            <div className="em-compose-field">

                                <label htmlFor="em-subject">
                                    Subject
                                </label>

                                <input
                                    id="em-subject"
                                    value={compose.subject}
                                    onChange={(event) =>
                                        updateCompose(
                                            "subject",
                                            event.target.value
                                        )
                                    }
                                />

                            </div>

                            <textarea
                                className="em-compose-editor"
                                aria-label="Message body"
                                placeholder="Write your message..."
                                value={compose.body}
                                onChange={(event) =>
                                    updateCompose("body", event.target.value)
                                }
                            />

                            {compose.attachments.length > 0 && (

                                <div className="em-compose-attachments">

                                    {compose.attachments.map((file) => (

                                        <div
                                            className="em-file-chip"
                                            key={file.id}
                                        >

                                            <Paperclip size={15} />

                                            <span>{file.name}</span>

                                            <button
                                                type="button"
                                                aria-label="Remove attachment"
                                                onClick={() =>
                                                    removeAttachment(file.id)
                                                }
                                            >
                                                <X size={15} />
                                            </button>

                                        </div>

                                    ))}

                                    <small>
                                        แสดงเฉพาะชื่อไฟล์ ยังไม่ได้อัปโหลด
                                    </small>

                                </div>

                            )}

                            <div className="em-compose-footer">

                                <button
                                    className="em-primary"
                                    disabled={sending}
                                    type="submit"
                                >
                                    {sending ? "Sending..." : "Send"}
                                    Queue (Demo)
                                </button>

                                <button
                                    className="em-secondary"
                                    type="button"
                                    onClick={saveDraft}
                                >
                                    Save Draft
                                </button>

                                <label
                                    className="em-attach-button"
                                    title="Attach files"
                                >

                                    <Paperclip size={21} />

                                    <input
                                        type="file"
                                        multiple
                                        aria-label="Attach files"
                                        onChange={addAttachments}
                                    />

                                </label>

                                <button
                                    type="button"
                                    className="em-icon-button em-discard"
                                    aria-label="Discard changes"
                                    onClick={closeCompose}
                                >
                                    <Trash2 size={19} />
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </section>
    </AppWorkspace>

    );

}