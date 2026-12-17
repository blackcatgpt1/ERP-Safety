"use strict";

const pool = require("../config/postgres");

// =========================================
// USER LIST
// =========================================

async function getUsers({
    search = "",
    status = "all",
    role = "",
    page = 1,
    limit = 20
} = {}) {

    const conditions = [];
    const values = [];
    let index = 1;

    const keyword = String(search || "").trim();

    if (keyword) {
        conditions.push(`
            (
                LOWER(u.email) LIKE $${index}
                OR LOWER(COALESCE(u.username, '')) LIKE $${index}
                OR LOWER(COALESCE(u.first_name, '')) LIKE $${index}
                OR LOWER(COALESCE(u.last_name, '')) LIKE $${index}
                OR LOWER(
                    COALESCE(u.first_name, '') || ' ' ||
                    COALESCE(u.last_name, '')
                ) LIKE $${index}
            )
        `);

        values.push(`%${keyword.toLowerCase()}%`);
        index++;
    }

    if (status === "active") {
        conditions.push("u.is_active = TRUE");
    } else if (status === "inactive") {
        conditions.push("u.is_active = FALSE");
    } else if (status === "unverified") {
        conditions.push("u.is_verified = FALSE");
    }

    if (role) {
        conditions.push(`
            EXISTS (
                SELECT 1
                FROM auth.user_roles fur
                JOIN auth.roles fr
                    ON fr.id = fur.role_id
                WHERE fur.user_id = u.id
                  AND fr.role_code = $${index}
            )
        `);

        values.push(String(role));
        index++;
    }

    const whereSQL = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const safePage = Math.max(
        1,
        Number.parseInt(page, 10) || 1
    );

    const safeLimit = Math.min(
        100,
        Math.max(1, Number.parseInt(limit, 10) || 20)
    );

    const offset = (safePage - 1) * safeLimit;

    const result = await pool.query(`
        SELECT
            u.id,
            u.staff_id,
            u.email,
            u.username,
            u.first_name,
            u.last_name,
            u.avatar_url,
            u.is_active,
            u.is_verified,
            u.must_change_password,
            u.last_login_at,
            u.created_at,

            rr.phone,
            rr.department,
            rr.position_title,

            COALESCE(
                (
                    SELECT jsonb_agg(
                        jsonb_build_object(
                            'id', r.id,
                            'roleCode', r.role_code,
                            'roleName', r.role_name
                        )
                    )
                    FROM auth.user_roles ur
                    JOIN auth.roles r
                        ON r.id = ur.role_id
                    WHERE ur.user_id = u.id
                ),
                '[]'::jsonb
            ) AS roles,

            COUNT(*) OVER()::int AS total_count

        FROM auth.users u

        LEFT JOIN auth.registration_requests rr
            ON rr.user_id = u.id

        ${whereSQL}

        ORDER BY u.created_at DESC, u.id DESC

        LIMIT $${index}
        OFFSET $${index + 1}

    `, [...values, safeLimit, offset]);

    let total = result.rows.length
        ? Number(result.rows[0].total_count)
        : 0;

    if (result.rows.length === 0 && safePage > 1) {

        const count = await pool.query(`
            SELECT COUNT(*)::int AS total
            FROM auth.users u
            ${whereSQL}
        `, values);

        total = Number(count.rows[0].total);
    }

    return {
        items: result.rows.map(user => ({
            id: String(user.id),
            staffId: user.staff_id,
            email: user.email,
            username: user.username,

            firstName: user.first_name || "",
            lastName: user.last_name || "",

            fullName: [
                user.first_name,
                user.last_name
            ].filter(Boolean).join(" "),

            avatarUrl: user.avatar_url || null,

            phone: user.phone || "",
            department: user.department || "",
            positionTitle: user.position_title || "",

            isActive: user.is_active,
            isVerified: user.is_verified,

            mustChangePassword: user.must_change_password,

            lastLoginAt: user.last_login_at,
            createdAt: user.created_at,

            roles: user.roles || []
        })),

        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit)
        }
    };
}

// =========================================
// USER STATISTICS
// =========================================

async function getUserStats() {

    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total,

            COUNT(*) FILTER (
                WHERE is_active = TRUE
            )::int AS active,

            COUNT(*) FILTER (
                WHERE is_active = FALSE
            )::int AS inactive,

            COUNT(*) FILTER (
                WHERE is_verified = FALSE
            )::int AS unverified,

            COUNT(*) FILTER (
                WHERE locked_until > NOW()
            )::int AS locked

        FROM auth.users
    `);

    const stats = result.rows[0];

    return {
        total: Number(stats.total),
        active: Number(stats.active),
        inactive: Number(stats.inactive),
        unverified: Number(stats.unverified),
        locked: Number(stats.locked)
    };
}

// =========================================
// ROLE LIST
// =========================================

async function getRoles() {

    const result = await pool.query(`
        SELECT
            r.id,
            r.role_code,
            r.role_name,
            r.is_system,
            r.is_active,

            COUNT(ur.user_id)::int AS user_count

        FROM auth.roles r

        LEFT JOIN auth.user_roles ur
            ON ur.role_id = r.id

        GROUP BY r.id

        ORDER BY r.role_name ASC
    `);

    return result.rows.map(role => ({
        id: String(role.id),
        roleCode: role.role_code,
        roleName: role.role_name,
        isSystem: role.is_system,
        isActive: role.is_active,
        userCount: Number(role.user_count)
    }));
}

// =========================================
// EXPORT
// =========================================

module.exports = {
    getUsers,
    getUserStats,
    getRoles
};

