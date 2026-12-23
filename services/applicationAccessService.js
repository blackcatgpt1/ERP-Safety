
"use strict";

const pool = require("../config/postgres");

// =========================================
// GET APPLICATIONS
// =========================================

async function getApplications() {
    const result = await pool.query(`
        SELECT
            id,
            app_code,
            app_name,
            description,
            route_path,
            permission_modules,
            is_active,
            created_at
        FROM auth.applications
        ORDER BY id ASC
    `);

    return result.rows;
}

// =========================================
// GET USERS FOR APPLICATION ASSIGNMENT
// =========================================

async function getUsers(search = "") {
    const result = await pool.query(`
        SELECT
            u.id,
            u.username,
            u.email,
            u.first_name,
            u.last_name,
            u.is_active,
            u.is_verified,

            COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'id', r.id,
                        'roleCode', r.role_code,
                        'roleName', r.role_name
                    )
                ) FILTER (WHERE r.id IS NOT NULL),
                '[]'::jsonb
            ) AS roles

        FROM auth.users u

        LEFT JOIN auth.user_roles ur
            ON ur.user_id = u.id

        LEFT JOIN auth.roles r
            ON r.id = ur.role_id

        WHERE
            $1 = ''
            OR LOWER(u.username) LIKE LOWER($2)
            OR LOWER(u.email) LIKE LOWER($2)
            OR LOWER(
                COALESCE(u.first_name, '') || ' ' ||
                COALESCE(u.last_name, '')
            ) LIKE LOWER($2)

        GROUP BY u.id

        ORDER BY u.created_at DESC

        LIMIT 100
    `, [search.trim(), `%${search.trim()}%`]);

    return result.rows;
}

// =========================================
// GET APPLICATION ACCESS
// =========================================

async function getUserAccess(userId) {
    const result = await pool.query(`
        SELECT
            uaa.id,
            uaa.user_id,
            uaa.application_id,
            uaa.role_id,
            uaa.is_active,
            uaa.granted_at,
            uaa.updated_at,

            a.app_code,
            a.app_name,

            r.role_code,
            r.role_name,

            grantor.username AS granted_by_username

        FROM auth.user_application_access uaa

        JOIN auth.applications a
            ON a.id = uaa.application_id

        JOIN auth.roles r
            ON r.id = uaa.role_id

        LEFT JOIN auth.users grantor
            ON grantor.id = uaa.granted_by

        WHERE uaa.user_id = $1

        ORDER BY a.app_name ASC
    `, [userId]);

    return result.rows;
}

// =========================================
// GET APPLICATION USERS
// =========================================

async function getApplicationUsers(applicationId) {
    const result = await pool.query(`
        SELECT
            uaa.id,
            uaa.is_active,
            uaa.granted_at,

            u.id AS user_id,
            u.username,
            u.email,
            u.first_name,
            u.last_name,

            r.id AS role_id,
            r.role_code,
            r.role_name

        FROM auth.user_application_access uaa

        JOIN auth.users u
            ON u.id = uaa.user_id

        JOIN auth.roles r
            ON r.id = uaa.role_id

        WHERE uaa.application_id = $1

        ORDER BY u.username ASC
    `, [applicationId]);

    return result.rows;
}

// =========================================
// GRANT APPLICATION ACCESS
// =========================================

async function grantAccess({
    userId,
    applicationId,
    roleId,
    grantedBy
}) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const user = await client.query(`
            SELECT id
            FROM auth.users
            WHERE id = $1
              AND is_active = TRUE
            FOR UPDATE
        `, [userId]);

        if (!user.rowCount) {
            throw new Error("USER_NOT_FOUND_OR_INACTIVE");
        }

        const app = await client.query(`
            SELECT id
            FROM auth.applications
            WHERE id = $1
              AND is_active = TRUE
        `, [applicationId]);

        if (!app.rowCount) {
            throw new Error("APPLICATION_NOT_FOUND_OR_INACTIVE");
        }

        const role = await client.query(`
            SELECT id
            FROM auth.roles
            WHERE id = $1
              AND is_active = TRUE
        `, [roleId]);

        if (!role.rowCount) {
            throw new Error("ROLE_NOT_FOUND_OR_INACTIVE");
        }

        const result = await client.query(`
            INSERT INTO auth.user_application_access (
                user_id,
                application_id,
                role_id,
                granted_by,
                is_active,
                granted_at,
                updated_at
            )
            VALUES ($1, $2, $3, $4, TRUE, NOW(), NOW())

            ON CONFLICT (user_id, application_id)

            DO UPDATE SET
                role_id = EXCLUDED.role_id,
                granted_by = EXCLUDED.granted_by,
                is_active = TRUE,
                updated_at = NOW()

            RETURNING *
        `, [
            userId,
            applicationId,
            roleId,
            grantedBy
        ]);

        await client.query("COMMIT");

        return result.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

// =========================================
// REVOKE APPLICATION ACCESS
// =========================================

async function revokeAccess({
    userId,
    applicationId
}) {
    const result = await pool.query(`
        UPDATE auth.user_application_access

        SET
            is_active = FALSE,
            updated_at = NOW()

        WHERE user_id = $1
          AND application_id = $2
          AND is_active = TRUE

        RETURNING *
    `, [userId, applicationId]);

    if (!result.rowCount) {
        throw new Error("ACCESS_NOT_FOUND");
    }

    return result.rows[0];
}

// =========================================
// EXPORT
// =========================================

module.exports = {
    getApplications,
    getUsers,
    getUserAccess,
    getApplicationUsers,
    grantAccess,
    revokeAccess
};
