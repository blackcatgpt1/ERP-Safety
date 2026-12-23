import { useState } from "react";
import { KeyRound, Search, RefreshCw, ShieldCheck } from "lucide-react";
import { useAccessData, labelModule } from "../access/accessApi";
import "../access/Access.css";

export default function Permissions({ onManageRoles }) {
  const { roles, permissions, loading, error, reload } = useAccessData();
  const [search, setSearch] = useState("");
  const [module, setModule] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("all");
  const [expanded, setExpanded] = useState("");
  const modules = [...new Set(permissions.map(p => p.module))];
  const grantedRoles = p => roles.filter(r => r.isActive && p.isActive && (r.roleCode === "super_admin" || r.permissionCodes.includes(p.code)));
  const filtered = permissions.filter(p => (!module || p.module === module) &&
    (status === "all" || p.isActive === (status === "active")) &&
    (!roleId || grantedRoles(p).some(r => r.id === roleId)) &&
    (p.code + " " + p.name).toLowerCase().includes(search.toLowerCase()));
  return <div className="rbac">
    <header className="rbac-heading"><div><h1>Permissions</h1><p>Browse system permissions and see which active roles grant access.</p></div><button className="rbac-btn primary" onClick={onManageRoles}><ShieldCheck size={18}/> Manage Roles</button></header>
    <div className="rbac-summary"><div><KeyRound size={20}/><span>Total permissions<strong>{loading ? "—" : permissions.length}</strong></span></div><div><ShieldCheck size={20}/><span>Active<strong>{loading ? "—" : permissions.filter(p => p.isActive).length}</strong></span></div><div><KeyRound size={20}/><span>Modules<strong>{loading ? "—" : modules.length}</strong></span></div></div>
    {error && <div className="rbac-alert error" role="alert">{error}</div>}
    <section className="rbac-panel">
      <div className="rbac-panel-header"><h2>Permission catalog</h2><button className="rbac-btn" disabled={loading} onClick={reload}><RefreshCw size={16}/> Refresh</button></div>
      <div className="rbac-filters"><label className="rbac-search"><Search size={17}/><input placeholder="Search permissions..." value={search} onChange={e => setSearch(e.target.value)}/></label>
        <select aria-label="Module" value={module} onChange={e => setModule(e.target.value)}><option value="">All modules</option>{modules.map(m => <option key={m} value={m}>{labelModule(m)}</option>)}</select>
        <select aria-label="Role" value={roleId} onChange={e => setRoleId(e.target.value)}><option value="">All roles</option>{roles.map(r => <option key={r.id} value={r.id}>{r.roleName}</option>)}</select>
        <select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
      </div>
      <div className="rbac-table-wrap"><table className="rbac-table"><thead><tr><th>Permission</th><th>Module</th><th>Action</th><th>Status</th><th>Active roles</th></tr></thead><tbody>
        {loading ? <tr><td colSpan={5}>Loading permissions...</td></tr> : filtered.length ? filtered.map(p => {
          const assigned = grantedRoles(p);
          return <tr key={p.code}><td><strong>{p.name}</strong><small>{p.code}</small></td><td>{labelModule(p.module)}</td><td>{p.action}</td><td><span className={"rbac-chip " + (p.isActive ? "active" : "inactive")}>{p.isActive ? "Active" : "Inactive"}</span></td><td><button className="rbac-btn" aria-expanded={expanded === p.code} onClick={() => setExpanded(expanded === p.code ? "" : p.code)}>{assigned.length} roles</button>{expanded === p.code && <div className="rbac-role-list">{assigned.length ? assigned.map(r => <span key={r.id}>{r.roleName}</span>) : "No active roles"}</div>}</td></tr>;
        }) : <tr><td colSpan={5}>No matching permissions.</td></tr>}
      </tbody></table></div>
      <p className="rbac-muted">{filtered.length} of {permissions.length} permissions. Assign or revoke permissions in Roles; the catalog is defined by ERP modules.</p>
    </section>
  </div>;
}
