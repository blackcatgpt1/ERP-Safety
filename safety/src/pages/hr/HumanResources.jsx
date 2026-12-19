import AppWorkspace from "../../layouts/AppWorkspace";
import { useState } from "react";

import {
    Users,
    UserRound,
    UserPlus,
    UserMinus,
    LayoutDashboard,
    Building2,
    BriefcaseBusiness,
    Network,
    Clock,
    CalendarDays,
    CalendarCheck,
    Wallet,
    ClipboardList,
    GraduationCap,
    FileText,
    Gift,
    Megaphone,
    ChartColumn,
    Search,
    Plus,
    X,
    Eye,
    Pencil,
    CheckCircle2,
    CircleAlert,
    ChevronRight,
    Info,
    Save,
} from "lucide-react";

import "./HumanResources.css";

/* =========================================
   HR NAVIGATION
========================================= */

const menuGroups = [
    {
        name: "OVERVIEW",
        items: [
            {
                id: "dashboard",
                name: "HR Dashboard",
                icon: LayoutDashboard,
            },
        ],
    },
    {
        name: "ORGANIZATION",
        items: [
            { id: "employees", name: "Employees", icon: Users },
            { id: "departments", name: "Departments", icon: Building2 },
            { id: "positions", name: "Positions", icon: BriefcaseBusiness },
            { id: "organization", name: "Organization Chart", icon: Network },
        ],
    },
    {
        name: "TIME & ATTENDANCE",
        items: [
            { id: "attendance", name: "Attendance", icon: Clock },
            { id: "schedule", name: "Work Schedule", icon: CalendarDays },
            { id: "leave", name: "Leave Management", icon: CalendarCheck },
            { id: "overtime", name: "Overtime", icon: Clock },
            { id: "holidays", name: "Holidays", icon: CalendarDays },
        ],
    },
    {
        name: "COMPENSATION",
        items: [
            { id: "payroll", name: "Payroll", icon: Wallet },
            { id: "benefits", name: "Benefits", icon: Gift },
        ],
    },
    {
        name: "TALENT MANAGEMENT",
        items: [
            { id: "recruitment", name: "Recruitment", icon: UserPlus },
            { id: "onboarding", name: "Onboarding", icon: UserPlus },
            { id: "offboarding", name: "Offboarding", icon: UserMinus },
            { id: "performance", name: "Performance", icon: ChartColumn },
            { id: "training", name: "Training", icon: GraduationCap },
        ],
    },
    {
        name: "RESOURCES",
        items: [
            { id: "documents", name: "Employee Documents", icon: FileText },
            { id: "announcements", name: "Announcements", icon: Megaphone },
            { id: "reports", name: "HR Reports", icon: ChartColumn },
        ],
    },
];

/* =========================================
   FORM CONFIGURATION
========================================= */

const field = (
    key,
    label,
    type = "text",
    options = [],
    required = true
) => ({
    key,
    label,
    type,
    options,
    required,
});

const configurations = {
    employees: {
        singular: "Employee",
        description: "จัดการข้อมูลและประวัติพนักงาน",
        columns: [
            ["employeeId", "Employee ID"],
            ["name", "Employee Name"],
            ["department", "Department"],
            ["position", "Position"],
            ["email", "Email"],
            ["status", "Status"],
        ],
        fields: [
            field("employeeId", "Employee ID"),
            field("name", "Full Name"),
            field("department", "Department", "department"),
            field("position", "Position", "position"),
            field("email", "Email Address", "email", [], false),
            field("phone", "Phone Number", "tel", [], false),
            field("startDate", "Start Date", "date"),
            field("employmentType", "Employment Type", "select", [
                "Full Time",
                "Part Time",
                "Contract",
                "Internship",
            ]),
            field("status", "Status", "select", [
                "Active",
                "Probation",
                "Inactive",
                "Resigned",
            ]),
        ],
    },

    departments: {
        singular: "Department",
        description: "จัดการแผนกภายในองค์กร",
        columns: [
            ["code", "Department Code"],
            ["name", "Department Name"],
            ["manager", "Manager"],
            ["status", "Status"],
        ],
        fields: [
            field("code", "Department Code"),
            field("name", "Department Name"),
            field("manager", "Department Manager", "text", [], false),
            field("status", "Status", "select", [
                "Active",
                "Inactive",
            ]),
        ],
    },

    positions: {
        singular: "Position",
        description: "จัดการตำแหน่งและระดับงาน",
        columns: [
            ["code", "Position Code"],
            ["name", "Position Name"],
            ["department", "Department"],
            ["level", "Job Level"],
            ["status", "Status"],
        ],
        fields: [
            field("code", "Position Code"),
            field("name", "Position Name"),
            field("department", "Department", "department"),
            field("level", "Job Level", "select", [
                "Staff",
                "Senior",
                "Supervisor",
                "Manager",
                "Director",
                "Executive",
            ]),
            field("status", "Status", "select", [
                "Active",
                "Inactive",
            ]),
        ],
    },

    attendance: {
        singular: "Attendance",
        description: "จัดการเวลาเข้าและออกงาน",
        columns: [
            ["employee", "Employee"],
            ["date", "Date"],
            ["checkIn", "Check In"],
            ["checkOut", "Check Out"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("date", "Date", "date"),
            field("checkIn", "Check In", "time", [], false),
            field("checkOut", "Check Out", "time", [], false),
            field("status", "Status", "select", [
                "Present",
                "Late",
                "Absent",
                "On Leave",
                "Work From Home",
            ]),
        ],
    },

    schedule: {
        singular: "Work Schedule",
        description: "กำหนดตารางและกะการทำงาน",
        columns: [
            ["employee", "Employee"],
            ["date", "Date"],
            ["shift", "Shift"],
            ["start", "Start Time"],
            ["end", "End Time"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("date", "Date", "date"),
            field("shift", "Shift Name"),
            field("start", "Start Time", "time"),
            field("end", "End Time", "time"),
        ],
    },

    leave: {
        singular: "Leave Request",
        description: "จัดการคำขอลาและการอนุมัติ",
        approval: true,
        columns: [
            ["employee", "Employee"],
            ["leaveType", "Leave Type"],
            ["startDate", "Start Date"],
            ["endDate", "End Date"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("leaveType", "Leave Type", "select", [
                "Annual Leave",
                "Sick Leave",
                "Personal Leave",
                "Maternity Leave",
                "Unpaid Leave",
                "Other",
            ]),
            field("startDate", "Start Date", "date"),
            field("endDate", "End Date", "date"),
            field("reason", "Reason", "textarea"),
        ],
    },

    overtime: {
        singular: "Overtime Request",
        description: "จัดการคำขอทำงานล่วงเวลา",
        approval: true,
        columns: [
            ["employee", "Employee"],
            ["date", "Date"],
            ["hours", "OT Hours"],
            ["reason", "Reason"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("date", "Date", "date"),
            field("hours", "Overtime Hours", "number"),
            field("reason", "Reason", "textarea"),
        ],
    },

    recruitment: {
        singular: "Candidate",
        description: "จัดการผู้สมัครและกระบวนการรับสมัคร",
        columns: [
            ["name", "Candidate Name"],
            ["position", "Position"],
            ["email", "Email"],
            ["date", "Application Date"],
            ["status", "Status"],
        ],
        fields: [
            field("name", "Candidate Name"),
            field("position", "Position", "position"),
            field("email", "Email", "email"),
            field("date", "Application Date", "date"),
            field("status", "Status", "select", [
                "Applied",
                "Screening",
                "Interview",
                "Offered",
                "Hired",
                "Rejected",
            ]),
        ],
    },

    onboarding: {
        singular: "Onboarding Task",
        description: "จัดการขั้นตอนสำหรับพนักงานเข้าใหม่",
        columns: [
            ["employee", "Employee"],
            ["task", "Task"],
            ["dueDate", "Due Date"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("task", "Task Name"),
            field("dueDate", "Due Date", "date"),
            field("status", "Status", "select", [
                "Pending",
                "In Progress",
                "Completed",
            ]),
        ],
    },

    offboarding: {
        singular: "Offboarding Task",
        description: "จัดการขั้นตอนส่งมอบงานและลาออก",
        columns: [
            ["employee", "Employee"],
            ["task", "Task"],
            ["dueDate", "Due Date"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("task", "Task Name"),
            field("dueDate", "Due Date", "date"),
            field("status", "Status", "select", [
                "Pending",
                "In Progress",
                "Completed",
            ]),
        ],
    },

    performance: {
        singular: "Performance Review",
        description: "จัดการรอบการประเมินผลพนักงาน",
        columns: [
            ["employee", "Employee"],
            ["period", "Review Period"],
            ["reviewer", "Reviewer"],
            ["status", "Status"],
        ],
        fields: [
            field("employee", "Employee", "employee"),
            field("period", "Review Period"),
            field("reviewer", "Reviewer"),
            field("status", "Status", "select", [
                "Pending",
                "In Progress",
                "Completed",
            ]),
        ],
    },

    training: {
        singular: "Training",
        description: "จัดการหลักสูตรและการฝึกอบรม",
        columns: [
            ["name", "Training Name"],
            ["trainer", "Trainer"],
            ["date", "Training Date"],
            ["status", "Status"],
        ],
        fields: [
            field("name", "Training Name"),
            field("trainer", "Trainer"),
            field("date", "Training Date", "date"),
            field("status", "Status", "select", [
                "Scheduled",
                "In Progress",
                "Completed",
                "Cancelled",
            ]),
        ],
    },

    benefits: {
        singular: "Benefit",
        description: "จัดการรายการสวัสดิการพนักงาน",
        columns: [
            ["name", "Benefit Name"],
            ["type", "Benefit Type"],
            ["status", "Status"],
        ],
        fields: [
            field("name", "Benefit Name"),
            field("type", "Benefit Type", "select", [
                "Health",
                "Insurance",
                "Allowance",
                "Welfare",
                "Other",
            ]),
            field("description", "Description", "textarea"),
            field("status", "Status", "select", [
                "Active",
                "Inactive",
            ]),
        ],
    },

    holidays: {
        singular: "Holiday",
        description: "จัดการปฏิทินวันหยุดบริษัท",
        columns: [
            ["name", "Holiday Name"],
            ["date", "Date"],
            ["type", "Holiday Type"],
        ],
        fields: [
            field("name", "Holiday Name"),
            field("date", "Date", "date"),
            field("type", "Holiday Type", "select", [
                "Public Holiday",
                "Company Holiday",
                "Special Holiday",
            ]),
        ],
    },

    announcements: {
        singular: "Announcement",
        description: "จัดการประกาศภายในองค์กรฉบับร่าง",
        columns: [
            ["title", "Title"],
            ["date", "Date"],
            ["audience", "Audience"],
            ["status", "Status"],
        ],
        fields: [
            field("title", "Title"),
            field("date", "Date", "date"),
            field("audience", "Audience", "select", [
                "All Employees",
                "Management",
                "HR Department",
            ]),
            field("content", "Content", "textarea"),
            field("status", "Status", "select", [
                "Draft",
                "Ready for Review",
            ]),
        ],
    },
};

const initialRecords = Object.fromEntries(
    Object.keys(configurations).map((key) => [key, []])
);

const statusColors = {
    Active: "green",
    Present: "green",
    Approved: "green",
    Completed: "green",
    Hired: "green",
    Pending: "yellow",
    Probation: "yellow",
    Late: "yellow",
    "On Leave": "purple",
    "In Progress": "blue",
    "Work From Home": "blue",
    Scheduled: "blue",
    Rejected: "red",
    Absent: "red",
    Resigned: "red",
    Cancelled: "red",
    Inactive: "gray",
    Draft: "gray",
};

function localDate() {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}

function StatusBadge({ value }) {
    return (
        <span className={`hr-badge ${statusColors[value] || "gray"}`}>
            {value || "—"}
        </span>
    );
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function HumanResourcesPage() {

    const [activePage, setActivePage] = useState("dashboard");
    const [records, setRecords] = useState(initialRecords);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState({});
    const [editingId, setEditingId] = useState(null);
    const [selected, setSelected] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const menus = menuGroups.flatMap((group) => group.items);

    const activeMenu = menus.find(
        (item) => item.id === activePage
    );

    const config = configurations[activePage];

    const currentRecords = records[activePage] || [];

    const today = localDate();

    const filteredRecords = currentRecords.filter((record) => {

        const text = Object.values(record)
            .join(" ")
            .toLowerCase();

        return (
            text.includes(search.trim().toLowerCase()) &&
            (!statusFilter || record.status === statusFilter)
        );

    });

    const availableStatuses = [
        ...new Set(
            currentRecords
                .map((record) => record.status)
                .filter(Boolean)
        ),
    ];

    const statistics = [
        {
            title: "Total Employees",
            value: records.employees.length,
            icon: Users,
            color: "blue",
        },
        {
            title: "Active Employees",
            value: records.employees.filter(
                (employee) => employee.status === "Active"
            ).length,
            icon: UserRound,
            color: "green",
        },
        {
            title: "Present Today",
            value: new Set(
                records.attendance
                    .filter((item) =>
                        item.date === today &&
                        ["Present", "Late"].includes(item.status)
                    )
                    .map((item) => item.employee)
            ).size,
            icon: Clock,
            color: "purple",
        },
        {
            title: "Pending Requests",
            value: [
                ...records.leave,
                ...records.overtime,
            ].filter(
                (item) => item.status === "Pending"
            ).length,
            icon: CircleAlert,
            color: "orange",
        },
    ];

    /* =========================================
       NAVIGATION
    ========================================= */

    function navigateTo(id) {
        setActivePage(id);
        setSearch("");
        setStatusFilter("");
        setFormOpen(false);
        setSelected(null);
        setMessage("");
        setError("");
    }

    /* =========================================
       FORM MANAGEMENT
    ========================================= */

    function openCreate(page = activePage) {

        const targetConfig = configurations[page];

        if (!targetConfig) return;

        const initial = Object.fromEntries(
            targetConfig.fields.map((item) => [
                item.key,
                item.type === "select"
                    ? item.options[0] || ""
                    : "",
            ])
        );

        navigateTo(page);

        setForm(initial);
        setEditingId(null);
        setFormOpen(true);

    }

    function openEdit(record) {

        setForm({ ...record });
        setEditingId(record.id);
        setFormOpen(true);
        setSelected(null);
        setError("");
        setMessage("");

    }

    function closeForm() {
        setFormOpen(false);
        setEditingId(null);
        setForm({});
        setError("");
    }

    function updateField(key, value) {

        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));

        setError("");

    }

    function saveRecord(event) {

        event.preventDefault();

        if (!config) return;

        const data = Object.fromEntries(
            config.fields.map((item) => [
                item.key,
                typeof form[item.key] === "string"
                    ? form[item.key].trim()
                    : form[item.key] ?? "",
            ])
        );

        const missing = config.fields.find(
            (item) => item.required && !String(data[item.key]).trim()
        );

        if (missing) {
            setError(`กรุณากรอก ${missing.label}`);
            return;
        }

        if (
            data.startDate &&
            data.endDate &&
            data.endDate < data.startDate
        ) {
            setError("วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น");
            return;
        }

        const uniqueKey =
            activePage === "employees"
                ? "employeeId"
                : ["departments", "positions"].includes(activePage)
                    ? "code"
                    : null;

        if (
            uniqueKey &&
            currentRecords.some((record) =>
                record.id !== editingId &&
                String(record[uniqueKey]).toLowerCase() ===
                String(data[uniqueKey]).toLowerCase()
            )
        ) {
            setError("รหัสนี้มีอยู่ในระบบแล้ว");
            return;
        }

        if (
            activePage === "attendance" &&
            currentRecords.some((record) =>
                record.id !== editingId &&
                record.employee === data.employee &&
                record.date === data.date
            )
        ) {
            setError("มีรายการลงเวลาของพนักงานในวันนี้แล้ว");
            return;
        }

        const record = {
            ...data,
            id: editingId || crypto.randomUUID(),
            updatedAt: new Date().toISOString(),
        };

        if (config.approval) {
            record.status = "Pending";
        }

        setRecords((previous) => ({
            ...previous,
            [activePage]: editingId
                ? previous[activePage].map((item) =>
                    item.id === editingId ? record : item
                )
                : [record, ...previous[activePage]],
        }));

        closeForm();

        setMessage(
            "บันทึกรายการฉบับทดสอบแล้ว ยังไม่ได้บันทึกลงฐานข้อมูล"
        );

    }

    /* =========================================
       APPROVAL PREVIEW
    ========================================= */

    function updateApproval(id, status) {

        if (!config?.approval) return;

        setRecords((previous) => ({
            ...previous,
            [activePage]: previous[activePage].map((record) =>
                record.id === id && record.status === "Pending"
                    ? { ...record, status }
                    : record
            ),
        }));

        setSelected(null);

        setMessage(`เปลี่ยนสถานะฉบับทดสอบเป็น ${status}`);

    }

    /* =========================================
       FIELD OPTIONS
    ========================================= */

    function getOptions(item) {

        if (item.type === "department") {
            return records.departments
                .filter((record) => record.status === "Active")
                .map((record) => ({
                    value: record.id,
                    label: record.name,
                }));
        }

        if (item.type === "position") {
            return records.positions
                .filter((record) => record.status === "Active")
                .filter((record) =>
                    activePage !== "employees" ||
                    record.department === form.department
                )
                .map((record) => ({
                    value: record.id,
                    label: record.name,
                }));
        }

        if (item.type === "employee") {
            return records.employees
                .filter((record) =>
                    ["Active", "Probation"].includes(record.status)
                )
                .map((record) => ({
                    value: record.id,
                    label: `${record.employeeId} - ${record.name}`,
                }));
        }

        return item.options.map((option) => ({
            value: option,
            label: option,
        }));

    }

    function displayValue(key, value) {

        const relations = {
            employee: "employees",
            department: "departments",
            position: "positions",
        };

        if (relations[key]) {
            return records[relations[key]].find(
                (item) => item.id === value
            )?.name || "—";
        }

        return value || "—";

    }

    function renderField(item) {

        const value = form[item.key] ?? "";

        const isSelect = [
            "select",
            "employee",
            "department",
            "position",
        ].includes(item.type);

        return (

            <label
                className={`hr-field ${
                    item.type === "textarea" ? "full-width" : ""
                }`}
                key={item.key}
            >

                <span>
                    {item.label}
                    {item.required && <b> *</b>}
                </span>

                {isSelect ? (

                    <select
                        required={item.required}
                        value={value}
                        onChange={(event) => {

                            updateField(item.key, event.target.value);

                            if (
                                activePage === "employees" &&
                                item.key === "department"
                            ) {
                                updateField("position", "");
                            }

                        }}
                    >

                        <option value="">Select option</option>

                        {getOptions(item).map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}

                    </select>

                ) : item.type === "textarea" ? (

                    <textarea
                        required={item.required}
                        value={value}
                        onChange={(event) =>
                            updateField(item.key, event.target.value)
                        }
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                    />

                ) : (

                    <input
                        type={item.type}
                        required={item.required}
                        value={value}
                        min={item.type === "number" ? "0.5" : undefined}
                        step={item.type === "number" ? "0.5" : undefined}
                        onChange={(event) =>
                            updateField(item.key, event.target.value)
                        }
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                    />

                )}

            </label>

        );

    }

    /* =========================================
       EMPTY STATE
    ========================================= */

    function EmptyState({ icon: Icon = Users, text, description }) {

        return (

            <div className="hr-empty">

                <Icon size={46} strokeWidth={1.3} />

                <h4>{text}</h4>

                <p>{description}</p>

            </div>

        );

    }

    /* =========================================
       DASHBOARD
    ========================================= */

    function renderDashboard() {

        const recentRequests = records.leave.slice(0, 5);

        const upcomingHolidays = records.holidays
            .filter((item) => item.date >= today)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 5);

        return (

            <>

                <div className="hr-stats">

                    {statistics.map((stat) => {

                        const Icon = stat.icon;

                        return (

                            <div className="hr-stat-card" key={stat.title}>

                                <div className={`hr-stat-icon ${stat.color}`}>
                                    <Icon size={24} />
                                </div>

                                <div>
                                    <span>{stat.title}</span>
                                    <h2>{stat.value}</h2>
                                </div>

                            </div>

                        );

                    })}

                </div>

                <div className="hr-panel">

                    <div className="hr-panel-header">
                        <h3>Quick Actions</h3>
                    </div>

                    <div className="hr-quick-actions">

                        {[
                            ["employees", "Add Employee", UserPlus],
                            ["departments", "Add Department", Building2],
                            ["attendance", "Record Attendance", Clock],
                            ["leave", "New Leave Request", CalendarCheck],
                        ].map(([page, label, Icon]) => (

                            <button
                                key={page}
                                onClick={() => openCreate(page)}
                            >
                                <Icon size={21} />
                                <span>{label}</span>
                                <ChevronRight size={16} />
                            </button>

                        ))}

                    </div>

                </div>

                <div className="hr-dashboard-grid">

                    <div className="hr-panel">

                        <div className="hr-panel-header">

                            <h3>Employees by Department</h3>

                            <button
                                className="hr-text-button"
                                onClick={() => navigateTo("departments")}
                            >
                                View All
                            </button>

                        </div>

                        <div className="hr-panel-body">

                            {!records.departments.length ? (

                                <EmptyState
                                    icon={Building2}
                                    text="No departments"
                                    description="สร้างแผนกเพื่อแสดงข้อมูลบุคลากร"
                                />

                            ) : (

                                records.departments.map((department) => {

                                    const total = records.employees.filter(
                                        (item) =>
                                            item.department === department.id
                                    ).length;

                                    const percent = records.employees.length
                                        ? total / records.employees.length * 100
                                        : 0;

                                    return (

                                        <div
                                            className="hr-chart-row"
                                            key={department.id}
                                        >

                                            <div>
                                                <strong>{department.name}</strong>
                                                <span>{total} Employees</span>
                                            </div>

                                            <div className="hr-progress">
                                                <span
                                                    style={{
                                                        width: `${percent}%`,
                                                    }}
                                                />
                                            </div>

                                        </div>

                                    );

                                })

                            )}

                        </div>

                    </div>

                    <div className="hr-panel">

                        <div className="hr-panel-header">
                            <h3>Attendance Summary</h3>
                        </div>

                        <div className="hr-panel-body">

                            {[
                                ["Present", "green"],
                                ["Late", "orange"],
                                ["Absent", "red"],
                                ["On Leave", "purple"],
                                ["Work From Home", "blue"],
                            ].map(([status, color]) => (

                                <div className="hr-summary-row" key={status}>

                                    <span className={`hr-dot ${color}`} />

                                    <span>{status}</span>

                                    <strong>
                                        {records.attendance.filter(
                                            (item) =>
                                                item.date === today &&
                                                item.status === status
                                        ).length}
                                    </strong>

                                </div>

                            ))}

                        </div>

                    </div>

                    <div className="hr-panel">

                        <div className="hr-panel-header">

                            <h3>Recent Leave Requests</h3>

                            <button
                                className="hr-text-button"
                                onClick={() => navigateTo("leave")}
                            >
                                View All
                            </button>

                        </div>

                        {!recentRequests.length ? (

                            <EmptyState
                                icon={CalendarCheck}
                                text="No leave requests"
                                description="ยังไม่มีคำขอลาในระบบ"
                            />

                        ) : (

                            <div className="hr-panel-body">

                                {recentRequests.map((item) => (

                                    <div className="hr-list-row" key={item.id}>

                                        <div>
                                            <strong>
                                                {displayValue("employee", item.employee)}
                                            </strong>
                                            <small>{item.leaveType}</small>
                                        </div>

                                        <StatusBadge value={item.status} />

                                    </div>

                                ))}

                            </div>

                        )}

                    </div>

                    <div className="hr-panel">

                        <div className="hr-panel-header">

                            <h3>Upcoming Holidays</h3>

                            <button
                                className="hr-text-button"
                                onClick={() => navigateTo("holidays")}
                            >
                                View All
                            </button>

                        </div>

                        {!upcomingHolidays.length ? (

                            <EmptyState
                                icon={CalendarDays}
                                text="No upcoming holidays"
                                description="ยังไม่มีรายการวันหยุด"
                            />

                        ) : (

                            <div className="hr-panel-body">

                                {upcomingHolidays.map((item) => (

                                    <div className="hr-list-row" key={item.id}>

                                        <div>
                                            <strong>{item.name}</strong>
                                            <small>{item.type}</small>
                                        </div>

                                        <span>{item.date}</span>

                                    </div>

                                ))}

                            </div>

                        )}

                    </div>

                </div>

            </>

        );

    }

    /* =========================================
       ORGANIZATION CHART
    ========================================= */

    function renderOrganization() {

        return (

            <div className="hr-panel">

                <div className="hr-panel-header">
                    <h3>Organization Chart</h3>
                </div>

                <div className="hr-organization">

                    <div className="hr-org-root">
                        <Building2 size={30} />
                        <strong>Safety ERP Organization</strong>
                    </div>

                    <div className="hr-org-line" />

                    <div className="hr-org-grid">

                        {records.departments.map((department) => (

                            <div className="hr-org-card" key={department.id}>

                                <Building2 size={23} />

                                <h4>{department.name}</h4>

                                <p>
                                    Manager: {department.manager || "—"}
                                </p>

                                <span>
                                    {records.employees.filter(
                                        (employee) =>
                                            employee.department === department.id
                                    ).length} Employees
                                </span>

                            </div>

                        ))}

                    </div>

                    {!records.departments.length && (

                        <EmptyState
                            icon={Network}
                            text="No organization structure"
                            description="เพิ่มข้อมูลแผนกเพื่อสร้างแผนผังองค์กร"
                        />

                    )}

                </div>

            </div>

        );

    }

    /* =========================================
       HR REPORTS
    ========================================= */

    function renderReports() {

        return (

            <div className="hr-panel">

                <div className="hr-panel-header">
                    <h3>HR Reports</h3>
                </div>

                <div className="hr-panel-body">

                    {[
                        ["employees", "Employee Report"],
                        ["departments", "Department Report"],
                        ["attendance", "Attendance Report"],
                        ["leave", "Leave Report"],
                        ["overtime", "Overtime Report"],
                        ["training", "Training Report"],
                    ].map(([page, label]) => (

                        <div className="hr-report-row" key={page}>

                            <div className="hr-report-icon">
                                <FileText size={23} />
                            </div>

                            <div>
                                <strong>{label}</strong>
                                <small>
                                    {records[page].length} Records
                                </small>
                            </div>

                            <button
                                className="hr-secondary"
                                onClick={() => navigateTo(page)}
                            >
                                View Records
                            </button>

                        </div>

                    ))}

                </div>

            </div>

        );

    }

    /* =========================================
       RECORD TABLE
    ========================================= */

    function renderTable() {

        return (

            <div className="hr-panel">

                <div className="hr-panel-header">

                    <div>
                        <h3>{activeMenu?.name}</h3>
                        <small>{config.description}</small>
                    </div>

                    <button
                        className="hr-primary"
                        onClick={() => openCreate()}
                    >
                        <Plus size={17} />
                        Add {config.singular}
                    </button>

                </div>

                <div className="hr-toolbar">

                    <label className="hr-search">

                        <Search size={18} />

                        <input
                            placeholder="Search records..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                    </label>

                    {availableStatuses.length > 0 && (

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                        >

                            <option value="">All Status</option>

                            {availableStatuses.map((status) => (
                                <option key={status}>{status}</option>
                            ))}

                        </select>

                    )}

                    <span className="hr-record-count">
                        {filteredRecords.length} Records
                    </span>

                </div>

                <div className="hr-table-wrapper">

                    <table className="hr-table">

                        <thead>

                            <tr>

                                {config.columns.map(([key, label]) => (
                                    <th key={key}>{label}</th>
                                ))}

                                <th>Action</th>

                            </tr>

                        </thead>

                        <tbody>

                            {filteredRecords.map((record) => (

                                <tr key={record.id}>

                                    {config.columns.map(([key]) => (

                                        <td key={key}>

                                            {key === "status" ? (
                                                <StatusBadge value={record[key]} />
                                            ) : (
                                                displayValue(key, record[key])
                                            )}

                                        </td>

                                    ))}

                                    <td>

                                        <div className="hr-row-actions">

                                            <button
                                                className="hr-icon-button"
                                                title="View Details"
                                                aria-label="View details"
                                                onClick={() => setSelected(record)}
                                            >
                                                <Eye size={17} />
                                            </button>

                                            <button
                                                className="hr-icon-button"
                                                title="Edit Record"
                                                aria-label="Edit record"
                                                disabled={
                                                    config.approval &&
                                                    record.status !== "Pending"
                                                }
                                                onClick={() => openEdit(record)}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                        </div>

                                    </td>

                                </tr>

                            ))}

                            {!filteredRecords.length && (

                                <tr>

                                    <td colSpan={config.columns.length + 1}>

                                        <EmptyState
                                            icon={activeMenu.icon}
                                            text="No records available"
                                            description={
                                                search || statusFilter
                                                    ? "ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา"
                                                    : `กด Add ${config.singular} เพื่อเพิ่มข้อมูล`
                                            }
                                        />

                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

            </div>

        );

    }

    /* =========================================
       PAGE RENDER
    ========================================= */

    return (

        <AppWorkspace title="Safety HR" description="Human Resources" icon={Users} groups={menuGroups} active={activePage} onNavigate={navigateTo}>
    <section className="hr-page">

            <div className="hr-header">

                <div className="hr-heading">

                    <div className="hr-header-icon">
                        <Users size={28} />
                    </div>

                    <div>
                        <h1>Human Resources Management</h1>
                        <p>จัดการบุคลากรและทรัพยากรบุคคลภายในองค์กร</p>
                    </div>

                </div>

                <button
                    className="hr-primary"
                    onClick={() => openCreate("employees")}
                >
                    <UserPlus size={18} />
                    Add Employee
                </button>

            </div>

            <div className="hr-notice">

                <Info size={18} />

                <span>
                    Development Mode: ใช้ข้อมูลทดสอบในหน่วยความจำ
                    ยังไม่เชื่อมต่อ PostgreSQL และ Backend API
                    ห้ามใช้ข้อมูลส่วนบุคคลจริง
                </span>

            </div>

            <div className="hr-layout">

                {/* HR SIDEBAR */}

                <aside className="hr-sidebar">

                    <div className="hr-sidebar-title">
                        HR Management
                    </div>

                    {menuGroups.map((group) => (

                        <div className="hr-nav-group" key={group.name}>

                            <span className="hr-group-label">
                                {group.name}
                            </span>

                            {group.items.map((item) => {

                                const Icon = item.icon;

                                return (

                                    <button
                                        key={item.id}
                                        className={`hr-nav-item ${
                                            activePage === item.id
                                                ? "active"
                                                : ""
                                        }`}
                                        aria-current={
                                            activePage === item.id
                                                ? "page"
                                                : undefined
                                        }
                                        onClick={() => navigateTo(item.id)}
                                    >
                                        <Icon size={17} />
                                        <span>{item.name}</span>
                                    </button>

                                );

                            })}

                        </div>

                    ))}

                </aside>

                {/* MAIN CONTENT */}

                <div className="hr-content">

                    <div className="hr-breadcrumb">
                        Human Resources
                        <ChevronRight size={14} />
                        <strong>{activeMenu?.name}</strong>
                    </div>

                    {message && (

                        <div className="hr-feedback" role="status">

                            <CheckCircle2 size={19} />

                            {message}

                            <button
                                className="hr-icon-button"
                                aria-label="Close message"
                                onClick={() => setMessage("")}
                            >
                                <X size={16} />
                            </button>

                        </div>

                    )}

                    {activePage === "dashboard" && renderDashboard()}

                    {activePage === "organization" && renderOrganization()}

                    {activePage === "reports" && renderReports()}

                    {config && renderTable()}

                    {["payroll", "documents"].includes(activePage) && (

                        <div className="hr-panel">

                            <div className="hr-panel-header">
                                <h3>{activeMenu?.name}</h3>
                            </div>

                            <EmptyState
                                icon={activeMenu.icon}
                                text="Pending Backend Integration"
                                description="โมดูลนี้ต้องเชื่อมต่อระบบฐานข้อมูล การจัดเก็บข้อมูลอย่างปลอดภัย และระบบกำหนดสิทธิ์ก่อนใช้งานจริง"
                            />

                        </div>

                    )}

                </div>

            </div>

            {/* CREATE / EDIT MODAL */}

            {formOpen && config && (

                <div className="hr-modal-overlay">

                    <div
                        className="hr-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="hr-form-title"
                    >

                        <div className="hr-modal-header">

                            <div>

                                <h2 id="hr-form-title">
                                    {editingId ? "Edit" : "Add"} {config.singular}
                                </h2>

                                <p>{config.description}</p>

                            </div>

                            <button
                                className="hr-icon-button"
                                aria-label="Close form"
                                onClick={closeForm}
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <form onSubmit={saveRecord}>

                            <div className="hr-modal-body">

                                {activePage === "employees" &&
                                    (!records.departments.length ||
                                        !records.positions.length) && (

                                    <div className="hr-form-notice">
                                        กรุณาสร้าง Department และ Position
                                        ก่อนเพิ่มพนักงาน
                                    </div>

                                )}

                                {error && (

                                    <div className="hr-error" role="alert">
                                        {error}
                                    </div>

                                )}

                                <div className="hr-form-grid">
                                    {config.fields.map(renderField)}
                                </div>

                            </div>

                            <div className="hr-modal-footer">

                                <button
                                    type="button"
                                    className="hr-secondary"
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="hr-primary"
                                >
                                    <Save size={17} />
                                    Save Record
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* RECORD DETAILS */}

            {selected && config && (

                <div className="hr-modal-overlay">

                    <div
                        className="hr-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="hr-detail-title"
                    >

                        <div className="hr-modal-header">

                            <h2 id="hr-detail-title">
                                {config.singular} Details
                            </h2>

                            <button
                                className="hr-icon-button"
                                aria-label="Close details"
                                onClick={() => setSelected(null)}
                            >
                                <X size={22} />
                            </button>

                        </div>

                        <div className="hr-modal-body">

                            <div className="hr-detail-grid">

                                {config.fields.map((item) => (

                                    <div
                                        className="hr-detail-item"
                                        key={item.key}
                                    >

                                        <span>{item.label}</span>

                                        <strong>
                                            {displayValue(
                                                item.key,
                                                selected[item.key]
                                            )}
                                        </strong>

                                    </div>

                                ))}

                                {config.approval && (

                                    <div className="hr-detail-item">

                                        <span>Status</span>

                                        <StatusBadge value={selected.status} />

                                    </div>

                                )}

                            </div>

                        </div>

                        <div className="hr-modal-footer">

                            {config.approval &&
                                selected.status === "Pending" && (

                                <>

                                    <button
                                        className="hr-danger"
                                        onClick={() =>
                                            updateApproval(selected.id, "Rejected")
                                        }
                                    >
                                        Reject
                                    </button>

                                    <button
                                        className="hr-success"
                                        onClick={() =>
                                            updateApproval(selected.id, "Approved")
                                        }
                                    >
                                        <CheckCircle2 size={17} />
                                        Approve
                                    </button>

                                </>

                            )}

                            <button
                                className="hr-secondary"
                                onClick={() => setSelected(null)}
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