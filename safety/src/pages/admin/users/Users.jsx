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
  Plus,
  Building2,
  Briefcase,
  Calendar,
  Clock,
  LoaderCircle,
  AlertCircle,
  Filter,
  Pencil,
} from "lucide-react";

// =========================================
// API REQUEST
// =========================================

async function apiRequest(endpoint, options = {}) {
  const { method = "GET", body } = options;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to complete request");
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

function StatCard({ title, value, icon: Icon, color, loading }) {
  return (
    <div className="um-stat-card">
      <div className="um-stat-content">
        <span>{title}</span>

        <h2>{loading ? "..." : (value ?? 0)}</h2>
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
    <div className="um-modal-overlay" onClick={onClose}>
      <div className="um-modal" onClick={(event) => event.stopPropagation()}>
        <div className="um-modal-header">
          <div>
            <h2>User Details</h2>
            <p>ข้อมูลบัญชีผู้ใช้งาน</p>
          </div>

          <button className="um-icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="um-detail-profile">
          <div className="um-avatar um-avatar-large">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} />
            ) : (
              getInitials(user)
            )}
          </div>

          <div>
            <h3>{user.fullName || user.username}</h3>
            <p>{user.username}</p>

            <span className={`um-status ${status.className}`}>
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
                  ? user.roles.map((role) => role.roleName).join(", ")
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
          <button className="um-btn um-btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================
// EDIT GLOBAL USER ROLES
// =========================================

function GlobalRolesEditor({
  user,
  roles,
  saving,
  disabled,
  setSaving,
  onSaved,
}) {
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [originalRoles, setOriginalRoles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load current global roles

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentRoles() {
      try {
        const result = await apiRequest(`/admin/users/${user.id}`);

        const details = result.data?.user ?? result.data;

        if (!Array.isArray(details?.roles)) {
          throw new Error("ไม่สามารถโหลด Role ปัจจุบันได้");
        }

        const codes = details.roles.map((role) =>
          typeof role === "string" ? role : (role.roleCode ?? role.role_code),
        );

        if (codes.some((code) => !code) || codes.includes("super_admin")) {
          throw new Error("ไม่สามารถแก้ไข Roles ของบัญชีนี้ได้");
        }

        if (cancelled) return;

        setSelectedRoles(codes);
        setOriginalRoles(codes);
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCurrentRoles();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  // Available global roles

  const editableRoles = roles.filter(
    (role) =>
      role.roleCode !== "super_admin" &&
      (role.isActive || selectedRoles.includes(role.roleCode)),
  );

  // Toggle role

  function toggleRole(roleCode) {
    setMessage("");
    setError("");

    setSelectedRoles((current) =>
      current.includes(roleCode)
        ? current.filter((code) => code !== roleCode)
        : [...current, roleCode],
    );
  }

  // Check changes

  const hasChanges =
    selectedRoles.length !== originalRoles.length ||
    selectedRoles.some((code) => !originalRoles.includes(code));

  // Save global roles

  async function saveRoles() {
    if (!ready || loading || saving || disabled) return;

    setError("");
    setMessage("");

    if (selectedRoles.length === 0) {
      setError("กรุณาเลือก Role อย่างน้อย 1 รายการ");

      return;
    }

    const invalidRole = selectedRoles.some(
      (code) =>
        !editableRoles.some((role) => role.roleCode === code && role.isActive),
    );

    if (invalidRole) {
      setError("กรุณานำ Role ที่ปิดใช้งานออก");

      return;
    }

    setSaving(true);

    try {
      await apiRequest(`/admin/users/${user.id}/roles`, {
        method: "PUT",
        body: {
          roleCodes: selectedRoles,
        },
      });

      setOriginalRoles([...selectedRoles]);

      setMessage("บันทึก Roles สำเร็จ");

      await onSaved?.();
    } catch (error) {
      setError(error.message || "ไม่สามารถบันทึก Roles ได้");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="um-form-section um-role-selection">
      <h3>Roles & Permissions</h3>

      <p className="um-form-hint">กำหนด Role หลักของบัญชีผู้ใช้งาน</p>

      {loading ? (
        <div className="um-empty-state">
          <LoaderCircle size={20} className="um-spin" />

          <span>Loading roles...</span>
        </div>
      ) : ready ? (
        <div className="um-role-options">
          {editableRoles.map((role) => (
            <label className="um-role-option" key={role.id}>
              <input
                type="checkbox"
                checked={selectedRoles.includes(role.roleCode)}
                onChange={() => toggleRole(role.roleCode)}
                disabled={saving || disabled}
              />

              <span className="um-role-option-info">
                <strong>{role.roleName}</strong>

                <small>
                  {role.description || role.roleCode}

                  {!role.isActive && " · Inactive"}
                </small>
              </span>
            </label>
          ))}
        </div>
      ) : null}

      <small className="um-form-hint">
        เลือกแล้ว {selectedRoles.length} Roles
      </small>

      {error && (
        <div className="um-error" role="alert">
          <AlertCircle size={17} />

          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="um-role-save-success">
          <UserCheck size={18} />

          <span>{message}</span>
        </div>
      )}

      <div className="um-role-save-actions">
        <button
          type="button"
          className="um-btn um-btn-primary"
          onClick={saveRoles}
          disabled={loading || saving || disabled || !ready || !hasChanges}
        >
          {saving && <LoaderCircle className="um-spin" size={16} />}

          {saving ? "Saving Roles..." : "Save Roles"}
        </button>
      </div>
    </div>
  );
}

// =========================================
// EDIT USER APPLICATION ACCESS MODAL
// =========================================

function EditApplicationAccessModal({ user, onClose, onSaved, onRolesSaved }) {
  const [savingRoles, setSavingRoles] = useState(false);
  const [applications, setApplications] = useState([]);
  const [roles, setRoles] = useState([]);
  const [access, setAccess] = useState({});
  const [originalAccess, setOriginalAccess] = useState({});

  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =======================================
  // LOAD CURRENT APPLICATION ACCESS
  // =======================================

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [appsResult, rolesResult, accessResult] = await Promise.all([
          apiRequest("/admin/applications"),

          apiRequest("/admin/roles"),

          apiRequest(`/admin/application-access/users/${user.id}`),
        ]);

        // Validate API response

        if (
          !appsResult.success ||
          !rolesResult.success ||
          !accessResult.success ||
          !Array.isArray(appsResult.data) ||
          !Array.isArray(rolesResult.data) ||
          !Array.isArray(accessResult.data)
        ) {
          throw new Error("ไม่สามารถโหลดข้อมูลสิทธิ์ปัจจุบันได้");
        }

        // Validate application access records

        if (
          accessResult.data.some(
            (item) =>
              String(item.user_id) !== String(user.id) ||
              typeof item.is_active !== "boolean" ||
              !/^[1-9]\d*$/.test(String(item.application_id)) ||
              !/^[1-9]\d*$/.test(String(item.role_id)),
          )
        ) {
          throw new Error("รูปแบบข้อมูล Application Access ไม่ถูกต้อง");
        }

        // Convert database records into application access map

        const currentAccess = Object.fromEntries(
          accessResult.data

            .filter((item) => item.is_active === true)

            .map((item) => [String(item.application_id), String(item.role_id)]),
        );

        const catalogIds = new Set(
          appsResult.data.map((app) => String(app.id)),
        );

        if (Object.keys(currentAccess).some((id) => !catalogIds.has(id))) {
          throw new Error(
            "ข้อมูล Application ไม่ตรงกัน กรุณาตรวจสอบรายการ Application",
          );
        }

        if (cancelled) return;

        setApplications(appsResult.data);
        setRoles(rolesResult.data);

        setAccess({ ...currentAccess });
        setOriginalAccess({ ...currentAccess });

        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  // =======================================
  // AVAILABLE ROLES
  // =======================================

  const availableRoles = roles.filter(
    (role) => role.isActive && role.roleCode !== "super_admin",
  );

  // =======================================
  // CHANGE APPLICATION ROLE
  // =======================================

  function changeRole(appId, roleId) {
    setAccess((current) => {
      const next = { ...current };

      if (roleId === "") {
        delete next[appId];
      } else {
        next[appId] = String(roleId);
      }

      return next;
    });
  }

  // =======================================
  // SAVE CHANGES
  // =======================================

  async function saveChanges(event) {
    event.preventDefault();

    if (!ready || loading || saving || savingRoles) return;

    setError("");

    const invalidAccess = Object.entries(access).some(([appId, roleId]) => {
      const app = applications.find((item) => String(item.id) === appId);

      const validRole = availableRoles.some(
        (role) => String(role.id) === String(roleId),
      );

      return !app || !(app.is_active ?? app.isActive) || !validRole;
    });

    if (invalidAccess) {
      setError(
        "กรุณาแก้ไขหรือนำสิทธิ์ของ Application หรือ Role ที่ปิดใช้งานออก",
      );
      return;
    }

    const removedAccess = Object.keys(originalAccess).filter(
      (appId) => !Object.hasOwn(access, appId),
    );

    if (
      removedAccess.length > 0 &&
      !window.confirm(
        `ยืนยันการถอนสิทธิ์ ${removedAccess.length} Application หรือไม่?`,
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest(
        `/admin/application-access/users/${user.id}`,
        {
          method: "PUT",
          body: {
            applicationAccess: access,
          },
        },
      );

      if (!result.success) {
        throw new Error(result.message || "ไม่สามารถบันทึกสิทธิ์ได้");
      }

      await onSaved();
    } catch (error) {
      setError(error.message || "ไม่สามารถบันทึกข้อมูลได้");
    } finally {
      setSaving(false);
    }
  }

  // =======================================
  // RENDER
  // =======================================

  return (
    <div className="um-modal-overlay" onClick={() => !saving && onClose()}>
      <form
        className="um-modal um-add-user-modal um-edit-user-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-access-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={saveChanges}
      >
        <div className="um-modal-header">
          <div>
            <h2 id="edit-access-title">Edit User</h2>

            <p>จัดการสิทธิ์การเข้าใช้งาน Application</p>
          </div>

          <button
            type="button"
            className="um-icon-button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="um-add-user-content um-edit-content">
          <div className="um-form-section um-edit-profile">
            {/* USER INFORMATION */}

            <div className="um-form-section">
              <div className="um-user-cell">
                <div className="um-avatar">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || user.username}
                    />
                  ) : (
                    getInitials(user)
                  )}
                </div>

                <div className="um-user-info">
                  <strong>{user.fullName || user.username}</strong>

                  <span>{user.email}</span>
                </div>
              </div>
            </div>
          </div>

          {/* GLOBAL ROLES EDITOR */}

          <GlobalRolesEditor
            user={user}
            roles={roles}
            saving={savingRoles}
            disabled={loading || saving || !ready}
            setSaving={setSavingRoles}
            onSaved={onRolesSaved}
          />

          {/* APPLICATION ACCESS */}
          <div className="um-form-section um-edit-applications">
            <div className="um-form-section">
              <h3>Application Access</h3>

              <p className="um-form-hint">
                เลือก Role สำหรับแต่ละ Application หรือ No Access เพื่อถอนสิทธิ์
              </p>

              {loading ? (
                <div className="um-empty-state">
                  <LoaderCircle size={24} className="um-spin" />

                  <span>Loading access...</span>
                </div>
              ) : ready ? (
                <div className="um-role-options">
                  {applications.map((app) => {
                    const appId = String(app.id);

                    const currentRoleId = access[appId] || "";

                    const isActive = app.is_active ?? app.isActive;

                    const validCurrentRole = availableRoles.some(
                      (role) => String(role.id) === currentRoleId,
                    );

                    return (
                      <div className="um-role-option" key={appId}>
                        <span className="um-role-option-info">
                          <strong>{app.app_name || app.appName}</strong>

                          <small>
                            {app.app_code}
                            {" · "}
                            {isActive ? "Active" : "Inactive"}
                          </small>
                        </span>

                        <select
                          aria-label={`Role for ${app.app_name || app.appName}`}
                          value={currentRoleId}
                          disabled={saving}
                          onChange={(event) =>
                            changeRole(appId, event.target.value)
                          }
                          style={{
                            minWidth: "160px",
                            padding: "8px 10px",
                            border: "1px solid #dce1e7",
                            borderRadius: "7px",
                            background: "#fff",
                            color: "#1e293b",
                          }}
                        >
                          <option value="">No Access</option>

                          {currentRoleId && !validCurrentRole && (
                            <option value={currentRoleId} disabled>
                              Unavailable Role
                            </option>
                          )}

                          {availableRoles.map((role) => (
                            <option
                              key={role.id}
                              value={String(role.id)}
                              disabled={!isActive}
                            >
                              {role.roleName}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <small className="um-form-hint">
                ได้รับสิทธิ์ {Object.keys(access).length} Application
              </small>
            </div>
          </div>

          {error && (
            <div className="um-error" role="alert">
              <AlertCircle size={18} />

              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="um-modal-footer">
          <button
            type="button"
            className="um-btn um-btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="um-btn um-btn-primary"
            disabled={loading || saving || !ready}
          >
            {saving && <LoaderCircle className="um-spin" size={16} />}

            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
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

  const [applications, setApplications] = useState([]);
  // const [createdUserId, setCreatedUserId] = useState(null);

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
  const [editingUser, setEditingUser] = useState(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    department: "",
    position: "",
    roleCodes: [],
    applicationAccess: {},
  });

  // =======================================
  // LOAD USER STATISTICS
  // =======================================

  const loadStats = useCallback(async () => {
    setStatsLoading(true);

    try {
      const result = await apiRequest("/admin/users/stats");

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
      const result = await apiRequest("/admin/roles");

      setRoles(result.data || []);
    } catch (error) {
      console.error("USER ROLES:", error);
    }
  }, []);

  // =======================================
  // LOAD APPLICATIONS
  // =======================================

  const loadApplications = useCallback(async () => {
    try {
      const result = await apiRequest("/admin/applications");

      setApplications(result.data || []);
    } catch (error) {
      console.error("APPLICATIONS:", error);
      setApplications([]);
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

      const result = await apiRequest(`/admin/users?${params.toString()}`);

      setUsers(result.data || []);

      setPagination(
        result.pagination || {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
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
    loadApplications();
  }, [loadStats, loadRoles, loadApplications]);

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
  // ADD USER FORM
  // =======================================

  function updateCreateForm(event) {
    const { name, value } = event.target;
    setCreateForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function toggleCreateRole(roleCode) {
    setCreateForm((current) => ({
      ...current,
      roleCodes: current.roleCodes.includes(roleCode)
        ? current.roleCodes.filter((code) => code !== roleCode)
        : [...current.roleCodes, roleCode],
    }));
  }

  function closeAddUser(force = false) {
    if (creatingUser && !force) return;

    setShowAddUser(false);
    setCreateError("");

    setCreateForm({
      firstName: "",
      lastName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      department: "",
      position: "",
      roleCodes: [],
      applicationAccess: {},
    });
  }

  async function submitNewUser(event) {
    event.preventDefault();
    setCreateError("");

    if (createForm.password !== createForm.confirmPassword) {
      setCreateError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    if (createForm.roleCodes.length === 0) {
      setCreateError("กรุณาเลือก Role อย่างน้อย 1 รายการ");
      return;
    }

    // Validate application access
    const applicationAccess = Object.fromEntries(
      Object.entries(createForm.applicationAccess || {}).filter(
        ([, roleId]) => roleId !== "" && roleId != null,
      ),
    );

    setCreatingUser(true);

    try {
      const result = await apiRequest("/admin/users", {
        method: "POST",
        body: {
          firstName: createForm.firstName.trim(),
          lastName: createForm.lastName.trim(),
          username: createForm.username.trim(),
          email: createForm.email.trim(),
          password: createForm.password,
          confirmPassword: createForm.confirmPassword,
          phone: createForm.phone.trim(),
          department: createForm.department.trim(),

          // Existing account roles
          roleCodes: createForm.roleCodes,

          // Application-specific roles
          applicationAccess,
        },
      });

      if (!result?.success) {
        throw new Error(result?.message || "ไม่สามารถสร้างบัญชีผู้ใช้ได้");
      }

      closeAddUser(true);

      await Promise.all([
        loadUsers(),
        loadStats(),
        loadRoles(),
        loadApplications(),
      ]);
    } catch (error) {
      setCreateError(error.message || "ไม่สามารถสร้างบัญชีผู้ใช้ได้");
    } finally {
      setCreatingUser(false);
    }
  }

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

      user.roles?.map((item) => item.roleName).join(", ") || "",
    ]);

    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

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

          <p>จัดการบัญชีผู้ใช้งานและสิทธิ์การเข้าถึงระบบ</p>
        </div>

        <div className="um-header-actions">
          <button
            className="um-btn um-btn-primary"
            onClick={() => setShowAddUser(true)}
          >
            <Plus size={17} />
            Add User
          </button>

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

            <p>รายชื่อบัญชีผู้ใช้งานทั้งหมดในระบบ</p>
          </div>

          <span className="um-total-badge">{pagination.total} Users</span>
        </div>

        {/* FILTERS */}

        <div className="um-toolbar">
          <div className="um-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, username or email..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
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
                <option key={item.id} value={item.roleCode}>
                  {item.roleName}
                </option>
              ))}
            </select>
          </div>

          <button className="um-reset-button" onClick={resetFilters}>
            Reset
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="um-error">
            <AlertCircle size={19} />

            <span>{error}</span>

            <button onClick={loadUsers}>Retry</button>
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
                  <td colSpan="6" className="um-empty-state">
                    <LoaderCircle className="um-spin" size={25} />

                    <span>Loading users...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" className="um-empty-state">
                    Unable to load users.
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="um-empty-state">
                    <Users size={30} />

                    <span>No users found</span>

                    <small>ลองเปลี่ยนคำค้นหาหรือตัวกรอง</small>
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
                              <img src={user.avatarUrl} alt={user.fullName} />
                            ) : (
                              getInitials(user)
                            )}
                          </div>

                          <div className="um-user-info">
                            <strong>{user.fullName || user.username}</strong>

                            <span>{user.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* DEPARTMENT */}

                      <td>
                        <div className="um-department">
                          <strong>{user.department || "-"}</strong>

                          <span>{user.positionTitle || "-"}</span>
                        </div>
                      </td>

                      {/* ROLE */}

                      <td>
                        <div className="um-role-list">
                          {user.roles?.length ? (
                            user.roles.map((item) => (
                              <span className="um-role-badge" key={item.id}>
                                {item.roleName}
                              </span>
                            ))
                          ) : (
                            <span className="um-no-role">No Role</span>
                          )}
                        </div>
                      </td>

                      {/* STATUS */}

                      <td>
                        <span className={`um-status ${userStatus.className}`}>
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

                      {/* ACTIONS */}

                      <td>
                        <div className="um-user-actions">
                          {/* VIEW USER */}

                          <button
                            type="button"
                            className="um-action-button um-action-view"
                            title="View User Details"
                            aria-label="View User Details"
                            onClick={() => setSelectedUser(user)}
                          >
                            <Eye size={18} strokeWidth={2} color="#475569" />
                          </button>

                          {/* EDIT USER */}

                          <button
                            type="button"
                            className="um-action-button um-action-edit"
                            title="Edit Application Access"
                            aria-label="Edit Application Access"
                            onClick={() => setEditingUser(user)}
                            disabled={
                              user.isActive === false ||
                              user.roles?.some(
                                (role) => role.roleCode === "super_admin",
                              )
                            }
                          >
                            <Pencil size={18} strokeWidth={2} color="#2563eb" />
                          </button>
                        </div>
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
            Showing {users.length ? (page - 1) * limit + 1 : 0} to{" "}
            {(page - 1) * limit + users.length} of {pagination.total} users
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
              disabled={loading || page >= pagination.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* ADD USER MODAL */}

      {showAddUser && (
        <div className="um-modal-overlay" onClick={closeAddUser}>
          <form
            className="um-modal um-add-user-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={submitNewUser}
          >
            <div className="um-modal-header">
              <div>
                <h2>Add New User</h2>
                <p>สร้างบัญชีผู้ใช้งานและกำหนดสิทธิ์การเข้าถึง</p>
              </div>

              <button
                className="um-icon-button"
                type="button"
                onClick={closeAddUser}
                disabled={creatingUser}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="um-add-user-content">
              <div className="um-form-section">
                <h3>Account Information</h3>

                <div className="um-form-grid">
                  <label>
                    First Name *
                    <input
                      name="firstName"
                      value={createForm.firstName}
                      onChange={updateCreateForm}
                      placeholder="First name"
                      autoComplete="given-name"
                      required
                      maxLength={100}
                    />
                  </label>

                  <label>
                    Last Name *
                    <input
                      name="lastName"
                      value={createForm.lastName}
                      onChange={updateCreateForm}
                      placeholder="Last name"
                      autoComplete="family-name"
                      required
                      maxLength={100}
                    />
                  </label>

                  <label>
                    Username *
                    <input
                      name="username"
                      value={createForm.username}
                      onChange={updateCreateForm}
                      placeholder="username"
                      autoComplete="username"
                      minLength={3}
                      maxLength={64}
                      pattern="[a-zA-Z0-9_.-]{3,64}"
                      required
                    />
                  </label>

                  <label>
                    Email Address *
                    <input
                      type="email"
                      name="email"
                      value={createForm.email}
                      onChange={updateCreateForm}
                      placeholder="example@email.com"
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </label>

                  <label>
                    Password *
                    <input
                      type="password"
                      name="password"
                      value={createForm.password}
                      onChange={updateCreateForm}
                      placeholder="Enter password"
                      autoComplete="new-password"
                      required
                    />
                  </label>

                  <label>
                    Confirm Password *
                    <input
                      type="password"
                      name="confirmPassword"
                      value={createForm.confirmPassword}
                      onChange={updateCreateForm}
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      required
                    />
                  </label>
                </div>
              </div>

              <div className="um-form-section">
                <h3>Employee Information</h3>

                <div className="um-form-grid">
                  <label>
                    Phone
                    <input
                      type="tel"
                      name="phone"
                      value={createForm.phone}
                      onChange={updateCreateForm}
                      placeholder="Phone number"
                      maxLength={30}
                    />
                  </label>

                  <label>
                    Department
                    <input
                      name="department"
                      value={createForm.department}
                      onChange={updateCreateForm}
                      placeholder="Department"
                      maxLength={120}
                    />
                  </label>

                  <label>
                    Position
                    <input
                      name="position"
                      value={createForm.position}
                      onChange={updateCreateForm}
                      placeholder="Job position"
                      maxLength={120}
                    />
                  </label>
                </div>
              </div>

              <div className="um-form-section um-role-selection um-edit-roles">
                <h3>Roles & Permissions *</h3>
                <p className="um-form-hint">
                  เลือก Role ได้มากกว่า 1 รายการ โดยสิทธิ์การใช้งานจะอ้างอิงจาก
                  Permissions ที่กำหนดไว้ในแต่ละ Role
                </p>

                {roles.filter((item) => item.isActive).length === 0 ? (
                  <div className="um-empty-state">
                    ยังไม่มี Role ที่เปิดใช้งาน
                  </div>
                ) : (
                  <div className="um-role-options">
                    {roles
                      .filter((item) => item.isActive)
                      .map((item) => (
                        <label className="um-role-option" key={item.id}>
                          <input
                            type="checkbox"
                            checked={createForm.roleCodes.includes(
                              item.roleCode,
                            )}
                            onChange={() => toggleCreateRole(item.roleCode)}
                            disabled={creatingUser}
                          />
                          <span className="um-role-option-info">
                            <strong>{item.roleName}</strong>
                            <small>
                              {item.userCount ?? 0} assigned users
                              {item.isSystem ? " · System role" : ""}
                            </small>
                          </span>
                        </label>
                      ))}
                  </div>
                )}

                <small className="um-form-hint">
                  เลือกแล้ว {createForm.roleCodes.length} Role
                </small>
              </div>

              {/* APPLICATION ACCESS */}

              <div className="um-form-section um-role-selection">
                <h3>Application Access</h3>

                <p className="um-form-hint">
                  เลือกแอปพลิเคชันและกำหนด Role สำหรับแต่ละแอป
                </p>

                {applications.length === 0 ? (
                  <div className="um-empty-state">ไม่พบ Application</div>
                ) : (
                  <div className="um-role-options">
                    {applications.map((app) => {
                      const appId = String(app.id);

                      const appName =
                        app.app_name || app.appName || app.app_code;

                      const isActive = app.is_active ?? app.isActive ?? true;

                      return (
                        <label className="um-role-option" key={appId}>
                          <span className="um-role-option-info">
                            <strong>{appName}</strong>

                            <small>
                              {app.app_code}
                              {isActive ? " · Active" : " · Inactive"}
                            </small>
                          </span>

                          <select
                            value={createForm.applicationAccess?.[appId] || ""}
                            onChange={(event) => {
                              setCreateForm((current) => ({
                                ...current,

                                applicationAccess: {
                                  ...current.applicationAccess,
                                  [appId]: event.target.value,
                                },
                              }));
                            }}
                            disabled={creatingUser || !isActive}
                          >
                            <option value="">No Access</option>

                            {roles
                              .filter((item) => item.isActive)
                              .map((item) => (
                                <option key={item.id} value={String(item.id)}>
                                  {item.roleName}
                                </option>
                              ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                )}

                <small className="um-form-hint">
                  เลือกแล้ว{" "}
                  {
                    Object.values(createForm.applicationAccess || {}).filter(
                      Boolean,
                    ).length
                  }{" "}
                  Application
                </small>
              </div>

              {createError && (
                <div className="um-error" role="alert">
                  <AlertCircle size={18} />
                  <span>{createError}</span>
                </div>
              )}
            </div>

            <div className="um-modal-footer">
              <button
                className="um-btn um-btn-secondary"
                type="button"
                onClick={closeAddUser}
                disabled={creatingUser}
              >
                Cancel
              </button>

              <button
                className="um-btn um-btn-primary"
                type="submit"
                disabled={
                  creatingUser ||
                  roles.filter((item) => item.isActive).length === 0
                }
              >
                {creatingUser ? (
                  <LoaderCircle className="um-spin" size={16} />
                ) : (
                  <Plus size={16} />
                )}
                {creatingUser ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT USER APPLICATION ACCESS MODAL */}

      {editingUser && (
        <EditApplicationAccessModal
          key={editingUser.id}
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onRolesSaved={async () => {
            await Promise.all([loadUsers(), loadRoles(), loadStats()]);
          }}
          onSaved={async () => {
            setEditingUser(null);

            await Promise.all([
              loadUsers(),
              loadStats(),
              loadRoles(),
              loadApplications(),
            ]);
          }}
        />
      )}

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
