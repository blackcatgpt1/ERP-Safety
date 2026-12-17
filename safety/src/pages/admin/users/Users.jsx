
import { useState, useEffect, useCallback } from "react";
import "./Users.css";
import { API_BASE } from "../../../config/api";

import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  RefreshCw,
  Download,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  Clock,
  LoaderCircle,
  AlertCircle,
  Filter,
} from "lucide-react";

// =========================================
// API REQUEST
// =========================================

async function apiRequest(endpoint) {
  const response = await fetch(
    `${API_BASE}${endpoint}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to retrieve data"
    );
  }

  return result;
}

// =========================================
// HELPERS
// =========================================

function formatDate(date) {
  if (!date) return "Never";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "-";
  }

  return value.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getInitials(user) {
  const first = user.firstName?.[0] || "";
  const last = user.lastName?.[0] || "";

  return (first + last).toUpperCase() || "U";
}

function getStatus(user) {
  if (!user.isActive) {
    return {
      label: "Inactive",
      className: "um-status-inactive",
    };
  }

  if (!user.isVerified) {
    return {
      label: "Unverified",
      className: "um-status-unverified",
    };
  }

  return {
    label: "Active",
    className: "um-status-active",
  };
}

// =========================================
// STAT CARD
// =========================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}) {
  return (
    <div className="um-stat-card">

      <div className="um-stat-content">
        <span>{title}</span>

        <h2>
          {loading ? "..." : value ?? 0}
        </h2>
      </div>

      <div
        className="um-stat-icon"
        style={{
          background: `${color}15`,
          color,
        }}
      >
        <Icon size={23} />
      </div>

    </div>
  );
}

// =========================================
// USER DETAIL MODAL
// =========================================

function UserDetailModal({ user, onClose }) {
  if (!user) return null;

  const status = getStatus(user);

  return (
    <div
      className="um-modal-overlay"
      onClick={onClose}
    >

      <div
        className="um-modal"
        onClick={(event) => event.stopPropagation()}
      >

        <div className="um-modal-header">

          <div>
            <h2>User Details</h2>
            <p>ข้อมูลบัญชีผู้ใช้งาน</p>
          </div>

          <button
            className="um-icon-button"
            onClick={onClose}
          >
            <X size={20} />
          </button>

        </div>

        <div className="um-detail-profile">

          <div className="um-avatar um-avatar-large">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
              />
            ) : (
              getInitials(user)
            )}
          </div>

          <div>
            <h3>{user.fullName || user.username}</h3>
            <p>{user.username}</p>

            <span
              className={`um-status ${status.className}`}
            >
              {status.label}
            </span>
          </div>

        </div>

        <div className="um-detail-grid">

          <div className="um-detail-item">
            <Mail size={18} />
            <div>
              <small>Email</small>
              <strong>{user.email || "-"}</strong>
            </div>
          </div>

          <div className="um-detail-item">
            <Phone size={18} />
            <div>
              <small>Phone</small>
              <strong>{user.phone || "-"}</strong>
            </div>
          </div>

          <div className="um-detail-item">
            <Building2 size={18} />
            <div>
              <small>Department</small>
              <strong>{user.department || "-"}</strong>
            </div>
          </div>

          <div className="um-detail-item">
            <Briefcase size={18} />
            <div>
              <small>Position</small>
              <strong>{user.positionTitle || "-"}</strong>
            </div>
          </div>

          <div className="um-detail-item">
            <ShieldCheck size={18} />
            <div>
              <small>Roles</small>

              <strong>
                {user.roles?.length
                  ? user.roles
                      .map((role) => role.roleName)
                      .join(", ")
                  : "No role assigned"}
              </strong>
            </div>
          </div>

          <div className="um-detail-item">
            <Calendar size={18} />
            <div>
              <small>Created At</small>
              <strong>{formatDate(user.createdAt)}</strong>
            </div>
          </div>

          <div className="um-detail-item">
            <Clock size={18} />
            <div>
              <small>Last Login</small>
              <strong>{formatDate(user.lastLoginAt)}</strong>
            </div>
          </div>

        </div>

        <div className="um-modal-footer">

          <button
            className="um-btn um-btn-primary"
            onClick={onClose}
          >
            Close
          </button>

        </div>

      </div>

    </div>
  );
}

// =========================================
// MAIN USER MANAGEMENT
// =========================================

export default function UsersPage() {

  const [users, setUsers] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    unverified: 0,
  });

  const [roles, setRoles] = useState([]);

  const [loading, setLoading] = useState(true);

  const [statsLoading, setStatsLoading] = useState(true);

  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");

  const [role, setRole] = useState("");

  const [page, setPage] = useState(1);

  const limit = 10;

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [selectedUser, setSelectedUser] = useState(null);

  // =======================================
  // LOAD USER STATISTICS
  // =======================================

  const loadStats = useCallback(async () => {

    setStatsLoading(true);

    try {

      const result = await apiRequest(
        "/admin/users/stats"
      );

      setStats(result.data);

    } catch (error) {

      console.error("USER STATS:", error);

    } finally {

      setStatsLoading(false);

    }

  }, []);

  // =======================================
  // LOAD ROLES
  // =======================================

  const loadRoles = useCallback(async () => {

    try {

      const result = await apiRequest(
        "/admin/roles"
      );

      setRoles(result.data || []);

    } catch (error) {

      console.error("USER ROLES:", error);

    }

  }, []);

  // =======================================
  // LOAD USERS
  // =======================================

  const loadUsers = useCallback(async () => {

    setLoading(true);
    setError("");

    try {

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        status,
        role,
      });

      const result = await apiRequest(
        `/admin/users?${params.toString()}`
      );

      setUsers(result.data || []);

      setPagination(
        result.pagination || {
          page,
          limit,
          total: 0,
          totalPages: 0,
        }
      );

    } catch (error) {

      setUsers([]);

      setError(error.message);

    } finally {

      setLoading(false);

    }

  }, [page, search, status, role]);

  // =======================================
  // INITIAL LOAD
  // =======================================

  useEffect(() => {

    loadStats();
    loadRoles();

  }, [loadStats, loadRoles]);

  // =======================================
  // SEARCH DEBOUNCE
  // =======================================

  useEffect(() => {

    const timer = setTimeout(() => {

      setPage(1);
      setSearch(searchInput.trim());

    }, 350);

    return () => clearTimeout(timer);

  }, [searchInput]);

  // =======================================
  // USER DATA LOAD
  // =======================================

  useEffect(() => {

    loadUsers();

  }, [loadUsers]);

  // =======================================
  // EXPORT CSV
  // =======================================

  function exportUsers() {

    if (!users.length) return;

    const headers = [
      "ID",
      "Username",
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "Department",
      "Position",
      "Status",
      "Roles",
    ];

    const rows = users.map((user) => [

      user.id,
      user.username,
      user.firstName,
      user.lastName,
      user.email,
      user.phone,
      user.department,
      user.positionTitle,
      getStatus(user).label,

      user.roles
        ?.map((item) => item.roleName)
        .join(", ") || "",

    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "safety-erp-users.csv";

    link.click();

    URL.revokeObjectURL(url);
  }

  // =======================================
  // RESET FILTERS
  // =======================================

  function resetFilters() {

    setSearchInput("");
    setSearch("");
    setStatus("all");
    setRole("");
    setPage(1);

  }

  // =======================================
  // RENDER
  // =======================================

  return (

    <div className="um-container">

      {/* PAGE HEADER */}

      <div className="um-page-header">

        <div>
          <h1>User Management</h1>

          <p>
            จัดการบัญชีผู้ใช้งานและสิทธิ์การเข้าถึงระบบ
          </p>
        </div>

        <div className="um-header-actions">

          <button
            className="um-btn um-btn-secondary"
            onClick={() => {
              loadUsers();
              loadStats();
              loadRoles();
            }}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="um-btn um-btn-primary"
            onClick={exportUsers}
            disabled={!users.length}
          >
            <Download size={17} />
            Export CSV
          </button>

        </div>

      </div>

      {/* STATISTICS */}

      <div className="um-stats-grid">

        <StatCard
          title="Total Users"
          value={stats.total}
          icon={Users}
          color="#2563eb"
          loading={statsLoading}
        />

        <StatCard
          title="Active Users"
          value={stats.active}
          icon={UserCheck}
          color="#16a34a"
          loading={statsLoading}
        />

        <StatCard
          title="Inactive Users"
          value={stats.inactive}
          icon={UserX}
          color="#dc2626"
          loading={statsLoading}
        />

        <StatCard
          title="Unverified Users"
          value={stats.unverified}
          icon={ShieldCheck}
          color="#d97706"
          loading={statsLoading}
        />

      </div>

      {/* USER TABLE PANEL */}

      <section className="um-panel">

        <div className="um-panel-header">

          <div>
            <h2>All Users</h2>

            <p>
              รายชื่อบัญชีผู้ใช้งานทั้งหมดในระบบ
            </p>
          </div>

          <span className="um-total-badge">
            {pagination.total} Users
          </span>

        </div>

        {/* FILTERS */}

        <div className="um-toolbar">

          <div className="um-search">

            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, username or email..."
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />

            {searchInput && (
              <button
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}

          </div>

          <div className="um-filter">

            <Filter size={17} />

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="unverified">Unverified</option>
            </select>

          </div>

          <div className="um-filter">

            <ShieldCheck size={17} />

            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All Roles</option>

              {roles.map((item) => (
                <option
                  key={item.id}
                  value={item.roleCode}
                >
                  {item.roleName}
                </option>
              ))}

            </select>

          </div>

          <button
            className="um-reset-button"
            onClick={resetFilters}
          >
            Reset
          </button>

        </div>

        {/* ERROR */}

        {error && (

          <div className="um-error">

            <AlertCircle size={19} />

            <span>{error}</span>

            <button onClick={loadUsers}>
              Retry
            </button>

          </div>

        )}

        {/* TABLE */}

        <div className="um-table-wrapper">

          <table className="um-table">

            <thead>
              <tr>
                <th>USER</th>
                <th>DEPARTMENT</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>LAST LOGIN</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td
                    colSpan="6"
                    className="um-empty-state"
                  >
                    <LoaderCircle
                      className="um-spin"
                      size={25}
                    />

                    <span>Loading users...</span>
                  </td>
                </tr>

              ) : error ? (

                <tr>
                  <td
                    colSpan="6"
                    className="um-empty-state"
                  >
                    Unable to load users.
                  </td>
                </tr>

              ) : users.length === 0 ? (

                <tr>
                  <td
                    colSpan="6"
                    className="um-empty-state"
                  >
                    <Users size={30} />

                    <span>No users found</span>

                    <small>
                      ลองเปลี่ยนคำค้นหาหรือตัวกรอง
                    </small>
                  </td>
                </tr>

              ) : (

                users.map((user) => {

                  const userStatus = getStatus(user);

                  return (

                    <tr key={user.id}>

                      {/* USER */}

                      <td>

                        <div className="um-user-cell">

                          <div className="um-avatar">

                            {user.avatarUrl ? (

                              <img
                                src={user.avatarUrl}
                                alt={user.fullName}
                              />

                            ) : (

                              getInitials(user)

                            )}

                          </div>

                          <div className="um-user-info">

                            <strong>
                              {user.fullName || user.username}
                            </strong>

                            <span>
                              {user.email}
                            </span>

                          </div>

                        </div>

                      </td>

                      {/* DEPARTMENT */}

                      <td>

                        <div className="um-department">

                          <strong>
                            {user.department || "-"}
                          </strong>

                          <span>
                            {user.positionTitle || "-"}
                          </span>

                        </div>

                      </td>

                      {/* ROLE */}

                      <td>

                        <div className="um-role-list">

                          {user.roles?.length ? (

                            user.roles.map((item) => (

                              <span
                                className="um-role-badge"
                                key={item.id}
                              >
                                {item.roleName}
                              </span>

                            ))

                          ) : (

                            <span className="um-no-role">
                              No Role
                            </span>

                          )}

                        </div>

                      </td>

                      {/* STATUS */}

                      <td>

                        <span
                          className={`um-status ${userStatus.className}`}
                        >
                          <span className="um-status-dot" />
                          {userStatus.label}
                        </span>

                      </td>

                      {/* LAST LOGIN */}

                      <td>

                        <span className="um-date">
                          {formatDate(user.lastLoginAt)}
                        </span>

                      </td>

                      {/* ACTIONS */}

                      <td>

                        <button
                          className="um-icon-button"
                          title="View User Details"
                          onClick={() => setSelectedUser(user)}
                        >
                          <Eye size={18} />
                        </button>

                      </td>

                    </tr>

                  );

                })

              )}

            </tbody>

          </table>

        </div>

        {/* PAGINATION */}

        <div className="um-pagination">

          <span>
            Showing{" "}
            {users.length ? (page - 1) * limit + 1 : 0}
            {" "}to{" "}
            {(page - 1) * limit + users.length}
            {" "}of{" "}
            {pagination.total} users
          </span>

          <div className="um-pagination-actions">

            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              {page} / {Math.max(1, pagination.totalPages)}
            </span>

            <button
              disabled={
                loading ||
                page >= pagination.totalPages
              }
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={18} />
            </button>

          </div>

        </div>

      </section>

      {/* USER DETAIL MODAL */}

      {selectedUser && (

        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />

      )}

    </div>

  );
}
