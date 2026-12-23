"use strict";

const pool = require("../config/postgres");

function fail(message, statusCode = 400) {
    throw Object.assign(new Error(message), { statusCode });
}

function validate(body, creating) {
    if (!body || typeof body !== "object" || Array.isArray(body)) fail("Invalid role data");
    if (!Array.isArray(body.permissionCodes) || body.permissionCodes.length > 1000 ||
        body.permissionCodes.some(code => typeof code !== "string" || !code || code.length > 150)) {
        fail("Invalid permission codes");
    }
    const permissionCodes = [...new Set(body.permissionCodes)];
    if (typeof body.roleName !== "string" || !body.roleName.trim() || body.roleName.trim().length > 100) fail("Role name is required (max 100 characters)");
    if (typeof body.description !== "string" || body.description.length > 500) fail("Invalid description (max 500 characters)");
    if (typeof body.isActive !== "boolean") fail("Invalid role status");
    let roleCode;
    if (creating) {
        roleCode = typeof body.roleCode === "string" ? body.roleCode.trim() : "";
        if (!/^[a-z][a-z0-9_]{1,39}$/.test(roleCode) || roleCode === "super_admin") fail("Use 2-40 lowercase letters, numbers or underscores for the role code");
    } else if (typeof body.version !== "string" || !body.version) {
        fail("Role version required; refresh and try again");
    }
    return { roleCode, roleName: body.roleName.trim(), description: body.description.trim(), isActive: body.isActive, permissionCodes };
}

async function listPermissions() {
    const result = await pool.query(`
        SELECT permission_code AS code, permission_name AS name,
               module_code AS module, action_code AS action, is_active AS "isActive"
        FROM auth.permissions ORDER BY module_code, action_code, permission_code
    `);
    return result.rows;
}

async function listRoles() {
    const result = await pool.query(`
        SELECT r.id::text AS id, r.role_code AS "roleCode", r.role_name AS "roleName",
               COALESCE(r.description, '') AS description, r.is_system AS "isSystem",
               r.is_active AS "isActive", r.updated_at::text AS version,
               (SELECT count(*)::int FROM auth.user_roles ur WHERE ur.role_id=r.id) AS "userCount",
               COALESCE((SELECT jsonb_agg(p.permission_code ORDER BY p.permission_code)
                FROM auth.permissions p JOIN auth.role_permissions rp ON rp.permission_id=p.id
                WHERE rp.role_id=r.id AND p.is_active), '[]'::jsonb) AS "permissionCodes"
        FROM auth.roles r ORDER BY (r.role_code='super_admin') DESC, r.role_name
    `);
    return result.rows;
}

async function transaction(fn) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        if (error.code === "23505") fail("Role code already exists", 409);
        if (error.code === "23503") fail("Role is in use or a permission has changed; refresh and retry", 409);
        throw error;
    } finally {
        client.release();
    }
}

async function lockRole(client, id, version) {
    if (!/^[1-9]\d{0,18}$/.test(String(id)) || BigInt(id) > 9223372036854775807n) fail("Invalid role ID");
    const result = await client.query(`
        SELECT role_code, role_name, COALESCE(description,'') AS description,
               is_system, is_active, updated_at::text AS version
        FROM auth.roles WHERE id=$1 FOR UPDATE
    `, [id]);
    const role = result.rows[0];
    if (!role) fail("Role not found", 404);
    if (role.role_code === "super_admin") fail("Super Admin is protected", 403);
    if (role.version !== version) fail("Role changed since you opened it; refresh and try again", 409);
    return role;
}

async function replacePermissions(client, id, codes) {
    const permissions = await client.query(`
        SELECT id FROM auth.permissions WHERE is_active AND permission_code = ANY($1::text[]) FOR SHARE
    `, [codes]);
    if (permissions.rowCount !== codes.length) fail("One or more permissions is invalid or inactive; refresh and try again");
    // Keep inactive permission mappings intact; only active catalog entries are editable.
    await client.query(`
        DELETE FROM auth.role_permissions rp USING auth.permissions p
        WHERE rp.role_id=$1 AND rp.permission_id=p.id AND p.is_active
    `, [id]);
    await client.query(`
        INSERT INTO auth.role_permissions (role_id, permission_id)
        SELECT $1, id FROM auth.permissions WHERE is_active AND permission_code = ANY($2::text[])
    `, [id, codes]);
}

async function createRole(body) {
    const data = validate(body, true);
    return transaction(async client => {
        const result = await client.query(`
            INSERT INTO auth.roles (role_code,role_name,description,is_system,is_active,created_at,updated_at)
            VALUES ($1,$2,$3,FALSE,$4,NOW(),NOW()) RETURNING id::text AS id
        `, [data.roleCode, data.roleName, data.description, data.isActive]);
        const id = result.rows[0].id;
        await replacePermissions(client, id, data.permissionCodes);
        return { id };
    });
}

async function updateRole(id, body) {
    const data = validate(body, false);
    return transaction(async client => {
        const role = await lockRole(client, id, body.version);
        if (role.is_system && (role.role_name.trim() !== data.roleName || role.description.trim() !== data.description || role.is_active !== data.isActive)) {
            fail("System role details and status are protected", 403);
        }
        await replacePermissions(client, id, data.permissionCodes);
        if (role.is_system) {
            await client.query("UPDATE auth.roles SET updated_at=NOW() WHERE id=$1", [id]);
            return { id };
        }
        await client.query(`
            UPDATE auth.roles SET role_name=$2, description=$3, is_active=$4, updated_at=NOW() WHERE id=$1
        `, [id, data.roleName, data.description, data.isActive]);
        return { id };
    });
}

async function deleteRole(id, version) {
    return transaction(async client => {
        const role = await lockRole(client, id, version);
        if (role.is_system) fail("System roles cannot be deleted", 403);
        const assigned = await client.query("SELECT 1 FROM auth.user_roles WHERE role_id=$1 LIMIT 1", [id]);
        if (assigned.rowCount) fail("Remove this role from all users before deleting it", 409);
        await client.query("DELETE FROM auth.role_permissions WHERE role_id=$1", [id]);
        await client.query("DELETE FROM auth.roles WHERE id=$1", [id]);
        return { id };
    });
}

module.exports = { listPermissions, listRoles, createRole, updateRole, deleteRole };
