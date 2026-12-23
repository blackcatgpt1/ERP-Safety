
"use strict";

const pool = require("../config/postgres");

// Get all applications
async function getApplications() {
    const result = await pool.query(`
        SELECT *
        FROM auth.applications
        ORDER BY id ASC
    `);

    return result.rows;
}

// Get users
async function getUsers(search = "") {
    const result = await pool.query(`
        SELECT
            u.id,
            u.username,
            u.email,
            u.first_name,
            u.last_name,
            u.is_active,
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
        LEFT JOIN auth.user_roles ur ON ur.user_id = u.id
        LEFT JOIN auth.roles r ON r.id = ur.role_id
        WHERE
            $1 = ''
            OR u.username ILIKE $2
            OR u.email ILIKE $2
            OR (
                COALESCE(u.first_name, '') || ' ' ||
                COALESCE(u.last_name, '')
            ) ILIKE $2
        GROUP BY u.id
        ORDER BY u.username ASC
        LIMIT 100
    `, [search.trim(), `%${search.trim()}%`]);

    return result.rows;
}

// Get user's application access
async function getUserAccess(userId) {
    const result = await pool.query(`
        SELECT
            uaa.id,
            uaa.user_id,
            uaa.application_id,
            uaa.role_id,
            uaa.is_active,
            uaa.granted_at,
            a.app_code,
            a.app_name,
            r.role_code,
            r.role_name
        FROM auth.user_application_access uaa
        JOIN auth.applications a
            ON a.id = uaa.application_id
        JOIN auth.roles r
            ON r.id = uaa.role_id
        WHERE uaa.user_id = $1
        ORDER BY a.app_name
    `, [userId]);

    return result.rows;
}

// Get users assigned to an application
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
        JOIN auth.users u ON u.id = uaa.user_id
        JOIN auth.roles r ON r.id = uaa.role_id
        WHERE uaa.application_id = $1
        ORDER BY u.username
    `, [applicationId]);

    return result.rows;
}

// Grant or update application access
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
            WHERE id = $1 AND is_active = TRUE
        `, [userId]);

        if (!user.rowCount) {
            throw new Error("USER_NOT_FOUND_OR_INACTIVE");
        }

        const app = await client.query(`
            SELECT id
            FROM auth.applications
            WHERE id = $1 AND is_active = TRUE
        `, [applicationId]);

        if (!app.rowCount) {
            throw new Error("APPLICATION_NOT_FOUND_OR_INACTIVE");
        }

        const role = await client.query(`
            SELECT id
            FROM auth.roles
            WHERE id = $1 AND is_active = TRUE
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
                is_active
            )
            VALUES ($1, $2, $3, $4, TRUE)
            ON CONFLICT (user_id, application_id)
            DO UPDATE SET
                role_id = EXCLUDED.role_id,
                granted_by = EXCLUDED.granted_by,
                is_active = TRUE,
                updated_at = NOW()
            RETURNING *
        `, [userId, applicationId, roleId, grantedBy]);

        await client.query("COMMIT");

        return result.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

// Revoke application access
async function revokeAccess({ userId, applicationId }) {
    const result = await pool.query(`
        UPDATE auth.user_application_access
        SET is_active = FALSE,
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
// UPDATE USER APPLICATION ACCESS
// =========================================

async function updateUserApplicationAccess({
    userId,
    applicationAccess,
    grantedBy
}) {

    const entries = Object.entries(applicationAccess);

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        // ตรวจสอบ User

        const userResult = await client.query(`
            SELECT id
            FROM auth.users
            WHERE id = $1
              AND is_active = TRUE
            FOR UPDATE
        `, [userId]);

        if (userResult.rowCount === 0) {
            throw new Error("USER_NOT_FOUND_OR_INACTIVE");
        }

        const applicationIds = entries.map(
            ([applicationId]) => applicationId
        );

        const roleIds = [
            ...new Set(
                entries.map(
                    ([, roleId]) => String(roleId)
                )
            )
        ];

        // ตรวจสอบ Applications

        if (entries.length > 0) {

            const applicationsResult = await client.query(`
                SELECT id
                FROM auth.applications
                WHERE id = ANY($1::bigint[])
                  AND is_active = TRUE
            `, [applicationIds]);

            if (
                applicationsResult.rowCount !==
                applicationIds.length
            ) {
                throw new Error(
                    "APPLICATION_NOT_FOUND_OR_INACTIVE"
                );
            }

            // ตรวจสอบ Roles

            const rolesResult = await client.query(`
                SELECT id
                FROM auth.roles
                WHERE id = ANY($1::bigint[])
                  AND is_active = TRUE
                  AND role_code <> 'super_admin'
            `, [roleIds]);

            if (
                rolesResult.rowCount !== roleIds.length
            ) {
                throw new Error(
                    "ROLE_NOT_FOUND_OR_INACTIVE"
                );
            }
        }

        // ถอนสิทธิ์ Application ที่ไม่ได้เลือก

        await client.query(`
            UPDATE auth.user_application_access
            SET
                is_active = FALSE,
                updated_at = NOW()
            WHERE user_id = $1
              AND is_active = TRUE
              AND NOT (
                  application_id = ANY($2::bigint[])
              )
        `, [
            userId,
            applicationIds
        ]);

        // เพิ่มหรือแก้ไข Application Access

        for (const [applicationId, roleId] of entries) {

            await client.query(`
                INSERT INTO auth.user_application_access AS ua (
                    user_id,
                    application_id,
                    role_id,
                    granted_by,
                    is_active,
                    granted_at,
                    updated_at
                )
                VALUES (
                    $1, $2, $3, $4,
                    TRUE,
                    NOW(),
                    NOW()
                )
                ON CONFLICT (
                    user_id,
                    application_id
                )
                DO UPDATE SET
                    role_id = EXCLUDED.role_id,
                    is_active = TRUE,
                    granted_by = EXCLUDED.granted_by,
                    granted_at = NOW(),
                    updated_at = NOW()
                WHERE
                    ua.role_id IS DISTINCT FROM EXCLUDED.role_id
                    OR ua.is_active IS NOT TRUE
            `, [
                userId,
                applicationId,
                roleId,
                grantedBy
            ]);
        }

        await client.query("COMMIT");

        return {
            userId: String(userId),
            applicationAccess,
            applicationCount: entries.length
        };

    } catch (error) {

        await client.query("ROLLBACK").catch(() => {});

        throw error;

    } finally {

        client.release();

    }
}


async function getApplicationAccessForEdit(userId) {

    const result = await pool.query(`
        SELECT
            application_id,
            role_id
        FROM auth.user_application_access
        WHERE user_id = $1
          AND is_active = TRUE
        ORDER BY application_id
    `, [userId]);

    return Object.fromEntries(
        result.rows.map(row => [
            String(row.application_id),
            String(row.role_id)
        ])
    );
}


module.exports = {
    getApplications,
    getUsers,
    getUserAccess,
    getApplicationUsers,
    grantAccess,
    revokeAccess, 
    updateUserApplicationAccess,
    getApplicationAccessForEdit,
};
