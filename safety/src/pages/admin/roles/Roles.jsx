import { useMemo, useState } from "react";
import { ShieldCheck, Plus, Search, RefreshCw, Lock, Save, Trash2, Users, X, Check, Minus, ChevronDown, ChevronRight, KeyRound, SlidersHorizontal } from "lucide-react";
import { accessRequest, useAccessData, labelModule } from "../access/accessApi";
import "../access/Access.css";
import "./Roles.css";

const empty = () => ({ roleCode: "", roleName: "", description: "", isActive: true, permissionCodes: [] });
const actionOrder = ["view", "create", "edit", "delete", "export", "manage"];
const sortActions = (a, b) => (actionOrder.includes(a) ? actionOrder.indexOf(a) : 100) -
  (actionOrder.includes(b) ? actionOrder.indexOf(b) : 100) || a.localeCompare(b);
const displayModule = m => ({ crm: "CRM", hr: "Human Resources", audit: "Audit Logs" })[m] || labelModule(m);
const copyRole = role => ({ ...role, permissionCodes: [...role.permissionCodes] });
function changed(draft, baseline) {
  if (!draft) return false;
  if (!baseline) return true;
  return ["roleCode", "roleName", "description", "isActive"].some(k => draft[k] !== baseline[k]) ||
    [...draft.permissionCodes].sort().join("|") !== [...baseline.permissionCodes].sort().join("|");
}

function MatrixCheck({ checked, mixed, disabled, label, onChange }) {
  return <input className="rm-check" type="checkbox" aria-label={label} title={label}
    checked={checked} disabled={disabled}
    ref={el => { if (el) el.indeterminate = Boolean(mixed); }}
    onChange={e => onChange(e.target.checked)} />;
}

export default function Roles() {
  const { roles, permissions, loading, error, reload } = useAccessData();
  const [draft, setDraft] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");
  const [module, setModule] = useState("");
  const [grantFilter, setGrantFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");

  const active = useMemo(() => permissions.filter(p => p.isActive), [permissions]);
  const locked = draft?.roleCode === "super_admin";
  const system = Boolean(draft?.isSystem || locked);
  const dirty = changed(draft, baseline);
  const selected = new Set(locked ? active.map(p => p.code) : draft?.permissionCodes || []);
  const modules = [...new Set(active.map(p => p.module))].sort((a,b) => displayModule(a).localeCompare(displayModule(b)));
  const actions = [...new Set(active.map(p => p.action))].sort(sortActions);
  const needle = permissionSearch.trim().toLowerCase();
  const shown = active.filter(p => (!module || p.module === module)
    && (p.name + " " + p.code + " " + displayModule(p.module)).toLowerCase().includes(needle)
    && (grantFilter === "all" || selected.has(p.code) === (grantFilter === "granted")));
  const groups = modules.map(m => ({
    id: m,
    items: shown.filter(p => p.module === m),
    total: active.filter(p => p.module === m),
  })).filter(g => g.items.length);
  const selectedCount = active.filter(p => selected.has(p.code)).length;
  const filteredRoles = roles.filter(r => (r.roleName + " " + r.roleCode).toLowerCase().includes(search.trim().toLowerCase()));
  const canDiscard = () => !dirty || locked || window.confirm("Discard unsaved changes?");
  const ratio = active.length ? Math.round(selectedCount / active.length * 100) : 0;

  function assignDraft(role) {
    setDraft(role ? copyRole(role) : null);
    setBaseline(role ? copyRole(role) : null);
    setDetailsOpen(false);
  }
  function open(role) {
    if (role && role.id === draft?.id) return;
    if (!canDiscard()) return;
    if (role) assignDraft(role);
    else { setDraft(empty()); setBaseline(null); setDetailsOpen(true); }
    setPermissionSearch(""); setModule(""); setGrantFilter("all"); setMessage(""); setFailure("");
  }
  function change(key, value) { setDraft(d => ({ ...d, [key]: value })); }
  function toggle(codes, checked) {
    if (locked || saving || error) return;
    setDraft(d => {
      const next = new Set(d.permissionCodes);
      codes.forEach(code => checked ? next.add(code) : next.delete(code));
      return { ...d, permissionCodes: [...next] };
    });
  }
  async function refresh() {
    if (!canDiscard()) return;
    const currentId = draft?.id;
    const next = await reload();
    if (next) assignDraft(next.roles.find(r => r.id === currentId) || null);
    setFailure(""); setMessage("");
  }
  async function submit(event) {
    event.preventDefault();
    if (!draft || locked || saving || !dirty || error) return;
    if (!draft.isActive && baseline?.isActive && draft.userCount && !window.confirm("Disable access from this role for assigned users?")) return;
    setSaving(true); setFailure(""); setMessage("");
    try {
      const { id, roleCode, roleName, description, isActive, permissionCodes, version } = draft;
      const saved = await accessRequest("/admin/access/roles" + (id ? "/" + id : ""), id ? "PUT" : "POST",
        { roleCode, roleName, description, isActive, permissionCodes, version });
      const next = await reload();
      assignDraft(next?.roles.find(r => r.id === saved.id) || null);
      setMessage(next ? "Role saved successfully." : "Role saved. Refresh to load its latest details.");
    } catch (err) { setFailure(err.message); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!draft?.id || system || draft.userCount || saving || !window.confirm("Delete this unused role permanently?")) return;
    setSaving(true); setFailure(""); setMessage("");
    try {
      await accessRequest("/admin/access/roles/" + draft.id, "DELETE", { version: draft.version });
      assignDraft(null); await reload(); setMessage("Role deleted.");
    } catch (err) { setFailure(err.message); }
    finally { setSaving(false); }
  }

  return <div className="rbac rm-page">
    <header className="rm-heading">
      <div><h1>Roles &amp; Access</h1><p>Manage roles and configure module permissions.</p></div>
      <button type="button" className="rbac-btn primary rm-new" disabled={loading || Boolean(error) || saving} onClick={() => open(null)}><Plus size={17}/> New Role</button>
    </header>
    <div className="rm-overview" aria-label="Access overview">
      <div><span className="rm-stat-icon blue"><ShieldCheck size={19}/></span><div><small>Total roles</small><strong>{loading ? "—" : roles.length}</strong></div></div>
      <div><span className="rm-stat-icon violet"><Lock size={19}/></span><div><small>System roles</small><strong>{loading ? "—" : roles.filter(r => r.isSystem || r.roleCode === "super_admin").length}</strong></div></div>
      <div><span className="rm-stat-icon green"><KeyRound size={19}/></span><div><small>Permissions</small><strong>{loading ? "—" : active.length}</strong></div></div>
    </div>
    {error && <div className="rbac-alert error" role="alert">{error}</div>}
    {failure && <div className="rbac-alert error" role="alert">{failure}</div>}
    {message && <div className="rbac-alert success" role="status">{message}</div>}
    <div className="rm-layout">
      <aside className="rm-sidebar">
        <div className="rm-side-head"><h2>Roles <span>{roles.length}</span></h2><button type="button" className="rm-icon" title="Refresh" aria-label="Refresh roles" disabled={loading || saving} onClick={refresh}><RefreshCw size={16}/></button></div>
        <div className="rm-side-search"><label className="rbac-search"><Search size={16}/><input aria-label="Search roles" placeholder="Search roles..." value={search} onChange={e => setSearch(e.target.value)}/></label></div>
        <div className="rm-role-list">
          {loading && !roles.length ? <p className="rbac-muted">Loading roles...</p> : !filteredRoles.length ? <p className="rbac-muted">No roles found.</p> : filteredRoles.map(r => {
            const current = draft?.id === r.id;
            const superRole = r.roleCode === "super_admin";
            return <button type="button" key={r.id} className={"rm-role " + (current ? "selected" : "")}
              aria-pressed={current} disabled={saving || Boolean(error)} onClick={() => open(r)}>
              <span className={"rm-role-icon " + (superRole ? "protected" : "")}>{superRole ? <Lock size={15}/> : <ShieldCheck size={17}/>}</span>
              <span className="rm-role-text"><strong>{r.roleName}</strong><small>{r.userCount} {r.userCount === 1 ? "user" : "users"}</small></span>
              {!r.isActive ? <span className="rm-role-status" title="Inactive role"/> : <span className="rm-role-count">{superRole ? "All" : r.permissionCodes.length}</span>}
              {current && <ChevronRight size={14} className="rm-role-arrow"/>}
            </button>;
          })}
        </div>
      </aside>

      <section className="rm-workspace">
        {!draft ? <div className="rm-empty"><span><ShieldCheck size={30}/></span><h2>Select a role</h2><p>Choose a role from the list to view or edit its access.</p><button className="rbac-btn" disabled={loading || Boolean(error)} onClick={() => open(null)}><Plus size={16}/> Create a role</button></div> :
          <form className="rm-editor" onSubmit={submit}>
            <header className="rm-editor-head">
              <div className="rm-editor-title"><span className={"rm-big-icon " + (locked ? "protected" : "")}>{locked ? <Lock size={22}/> : <ShieldCheck size={24}/>}</span><div>
                <h2>{draft.id ? draft.roleName : "Create role"}</h2>
                <div className="rm-role-meta">{draft.id && <code>{draft.roleCode}</code>}<span className={"rm-pill " + (locked ? "protected" : system ? "system" : "")}>{locked ? "Protected" : system ? "System role" : "Custom role"}</span>
                  <span className={"rm-status " + (!draft.isActive ? "inactive" : "")}>{draft.isActive ? "Active" : "Inactive"}</span>
                  {draft.id && <span className="rm-member"><Users size={13}/> {draft.userCount}</span>}
                </div>
              </div></div>
              <button type="button" className="rm-icon" disabled={saving} aria-label="Close editor" title="Close editor" onClick={() => { if (canDiscard()) assignDraft(null); }}><X size={19}/></button>
            </header>
            <fieldset disabled={saving || Boolean(error)}>
              {locked ? <div className="rm-protected-note"><Lock size={17}/><div><strong>Full system access</strong><p>Super Admin permissions are automatically granted and cannot be changed.</p></div></div> :
                <div className="rm-details">
                  {!system && <button type="button" className="rm-details-toggle" aria-expanded={detailsOpen} onClick={() => setDetailsOpen(!detailsOpen)}><SlidersHorizontal size={15}/> Role details <ChevronDown size={16} className={detailsOpen ? "open" : ""}/></button>}
                  {(detailsOpen || !draft.id) && !system ? <div className="rbac-fields rm-fields">
                    <label>Role name<input required maxLength={100} value={draft.roleName} onChange={e => change("roleName", e.target.value)} placeholder="e.g. Sales Coordinator"/></label>
                    <label>Role code<input required pattern="[a-z][a-z0-9_]{1,39}" maxLength={40} value={draft.roleCode} disabled={Boolean(draft.id)} onChange={e => change("roleCode", e.target.value)} placeholder="sales_coordinator"/></label>
                    <label className="rbac-full">Description<textarea rows={2} maxLength={500} value={draft.description} onChange={e => change("description", e.target.value)} placeholder="What can this role do?"/></label>
                    <label className="rbac-check"><input type="checkbox" checked={draft.isActive} onChange={e => change("isActive", e.target.checked)}/> Active role</label>
                  </div> : draft.description && <p className="rm-description">{draft.description}</p>}
                </div>}
              <div className="rm-matrix">
                <div className="rm-matrix-head">
                  <div><h3>Permission matrix</h3><p>{groups.length} of {modules.length} modules</p></div>
                  <div className="rm-granted">
                    <div><strong>{selectedCount}<span> / {active.length}</span></strong><small>Permissions granted</small></div>
                    <span className="rm-progress" aria-label={ratio + "% granted"}><span style={{width: ratio + "%"}}/></span>
                  </div>
                </div>
                <div className="rm-filter">
                  <label className="rbac-search"><Search size={16}/><input aria-label="Find permissions" placeholder="Search modules or permissions..." value={permissionSearch} onChange={e => setPermissionSearch(e.target.value)}/></label>
                  <select aria-label="Filter module" value={module} onChange={e => setModule(e.target.value)}><option value="">All modules</option>{modules.map(m => <option key={m} value={m}>{displayModule(m)}</option>)}</select>
                  <select aria-label="Filter grants" value={grantFilter} onChange={e => setGrantFilter(e.target.value)}><option value="all">All permissions</option><option value="granted">Granted</option><option value="ungranted">Not granted</option></select>
                  {!locked && <div className="rm-bulk"><button type="button" className="rm-text-btn" disabled={!shown.length} onClick={() => toggle(shown.map(p => p.code), true)}>Grant visible</button><span/><button type="button" className="rm-text-btn" disabled={!shown.length} onClick={() => toggle(shown.map(p => p.code), false)}>Clear visible</button></div>}
                </div>
                <div className="rm-table-scroll" tabIndex={0} role="region" aria-label="Permissions table">
                  <table className="rm-table">
                    <thead><tr><th scope="col" className="rm-module-col">Module</th>{actions.map(a => {
                      const items = shown.filter(p => p.action === a);
                      const count = items.filter(p => selected.has(p.code)).length;
                      return <th scope="col" key={a}><div className="rm-column-head"><span>{labelModule(a)}</span>{!locked && <MatrixCheck checked={items.length > 0 && count === items.length} mixed={count > 0 && count < items.length} disabled={!items.length} label={"Toggle all visible " + a + " permissions"} onChange={v => toggle(items.map(p => p.code), v)}/>}</div></th>;
                    })}<th scope="col" className="rm-all-col">Granted</th></tr></thead>
                    <tbody>
                      {!groups.length && <tr><td className="rm-no-results" colSpan={actions.length + 2}>No matching permissions.</td></tr>}
                      {groups.map(g => {
                        const visibleCount = g.items.filter(p => selected.has(p.code)).length;
                        const allCount = g.total.filter(p => selected.has(p.code)).length;
                        return <tr key={g.id}>
                          <th scope="row"><span className="rm-module-name">{displayModule(g.id)}</span></th>
                          {actions.map(a => {
                            const items = g.items.filter(p => p.action === a);
                            const count = items.filter(p => selected.has(p.code)).length;
                            const label = items.map(p => p.name + " (" + p.code + ")").join(", ");
                            return <td key={a}>{!items.length ? <span className="rm-na" title="Not available in current filter"><Minus size={13}/></span> : locked ? <span title={label} aria-label={label + " granted"} className="rm-allowed"><Check size={16} strokeWidth={2.5}/></span> : <MatrixCheck checked={count === items.length} mixed={count > 0 && count < items.length} label={label} onChange={v => toggle(items.map(p => p.code),v)}/>}</td>;
                          })}
                          <td><div className="rm-row-total">{!locked && <MatrixCheck checked={visibleCount === g.items.length} mixed={visibleCount > 0 && visibleCount < g.items.length} label={"Toggle all visible " + displayModule(g.id) + " permissions"} onChange={v => toggle(g.items.map(p => p.code),v)}/>}<span className={allCount === g.total.length ? "full" : ""}>{allCount}/{g.total.length}</span></div></td>
                        </tr>;
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="rm-table-caption"><span>{shown.length} permissions shown</span><span>{locked ? <><Lock size={13}/> Read-only access</> : "Select a checkbox to grant or revoke access."}</span></div>
              </div>
              {!locked && <footer className="rm-footer">
                <div>{draft.id && !system && <button type="button" className="rbac-btn rm-delete" disabled={Boolean(draft.userCount)} title={draft.userCount ? "Remove user assignments first" : "Delete role"} onClick={remove}><Trash2 size={15}/> Delete role</button>}</div>
                <div className="rm-save-actions"><span className={dirty ? "rm-unsaved" : "rm-saved"}>{dirty ? "Unsaved changes" : <><Check size={14}/> All changes saved</>}</span><button type="button" className="rbac-btn" disabled={!dirty || saving} onClick={() => { if (baseline) assignDraft(baseline); else assignDraft(null); }}>Cancel</button><button type="submit" className="rbac-btn primary" disabled={!dirty || loading || saving || Boolean(error)}><Save size={16}/>{saving ? "Saving..." : "Save changes"}</button></div>
              </footer>}
            </fieldset>
          </form>}
      </section>
    </div>
  </div>;
}
