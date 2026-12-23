"use strict";

const pool = require("../config/postgres");

const { hashPassword, validatePassword } = require("../utils/password");

// =========================================
// HELPERS
// =========================================

function createError(code, message, statusCode = 400) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  return error;
}

function normalizeId(value) {
  const id = String(value || "");

  if (!/^[1-9]\d*$/.test(id)) {
    throw createError("INVALID_ID", "Invalid user ID");
  }

  return id;
}

function normalizeRoleCodes(roleCodes) {
  if (!Array.isArray(roleCodes)) {
    throw createError("INVALID_ROLES", "Roles must be an array");
  }

  const roles = [...new Set(roleCodes.map((value) => String(value).trim()))];

  if (roles.length > 20) {
    throw createError("INVALID_ROLES", "Too many roles");
  }

  if (roles.includes("super_admin")) {
    throw createError(
      "SUPER_ADMIN_FORBIDDEN",
      "Super Admin cannot be assigned through User Management",
      403,
    );
  }

  return roles;
}

// =========================================
// GET USERS
// =========================================

async function getUsers({
  search = "",
  status = "all",
  role = "",
  page = 1,
  limit = 20,
} = {}) {
  const conditions = [];
  const values = [];
  let index = 1;

  const keyword = String(search || "").trim();

  if (keyword) {
    conditions.push(`
            (
                LOWER(u.email) LIKE $${index}
                OR LOWER(u.username) LIKE $${index}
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
    conditions.push("u.is_active = TRUE AND u.is_verified = TRUE");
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

  const whereSQL = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);

  const safeLimit = Math.min(
    100,
    Math.max(1, Number.parseInt(limit, 10) || 20),
  );

  const offset = (safePage - 1) * safeLimit;

  const result = await pool.query(
    `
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

            COALESCE((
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
            ), '[]'::jsonb) AS roles,

            COUNT(*) OVER()::int AS total_count

        FROM auth.users u

        LEFT JOIN LATERAL (
            SELECT
                phone,
                department,
                position_title
            FROM auth.registration_requests
            WHERE user_id = u.id
            ORDER BY created_at DESC
            LIMIT 1
        ) rr ON TRUE

        ${whereSQL}

        ORDER BY u.created_at DESC, u.id DESC

        LIMIT $${index}
        OFFSET $${index + 1}

    `,
    [...values, safeLimit, offset],
  );

  let total = result.rows.length ? Number(result.rows[0].total_count) : 0;

  if (!result.rows.length && safePage > 1) {
    const count = await pool.query(
      `
            SELECT COUNT(*)::int AS total
            FROM auth.users u
            ${whereSQL}
        `,
      values,
    );

    total = Number(count.rows[0].total);
  }

  return {
    items: result.rows.map((user) => ({
      id: String(user.id),
      staffId: user.staff_id,
      email: user.email,
      username: user.username,

      firstName: user.first_name || "",
      lastName: user.last_name || "",

      fullName: [user.first_name, user.last_name].filter(Boolean).join(" "),

      avatarUrl: user.avatar_url || null,

      phone: user.phone || "",
      department: user.department || "",
      positionTitle: user.position_title || "",

      isActive: user.is_active,
      isVerified: user.is_verified,
      mustChangePassword: user.must_change_password,

      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,

      roles: user.roles || [],
    })),

    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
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
                AND is_verified = TRUE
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
    locked: Number(stats.locked),
  };
}

// =========================================
// GET ROLES
// =========================================

// =========================================
// GET ROLES WITH PERMISSIONS
// =========================================

async function getRoles() {
  const result = await pool.query(`
        SELECT
            r.id,
            r.role_code,
            r.role_name,
            r.description,
            r.is_system,
            r.is_active,

            (
                SELECT COUNT(*)
                FROM auth.user_roles ur
                WHERE ur.role_id = r.id
            )::int AS user_count,

            COALESCE(
                (
                    SELECT jsonb_agg(
                        jsonb_build_object(
                            'id', p.id,
                            'code', p.permission_code,
                            'name', p.permission_name,
                            'module', p.module_code,
                            'action', p.action_code
                        )
                        ORDER BY p.module_code, p.action_code
                    )
                    FROM auth.role_permissions rp
                    JOIN auth.permissions p
                        ON p.id = rp.permission_id
                    WHERE rp.role_id = r.id
                      AND p.is_active = TRUE
                ),
                '[]'::jsonb
            ) AS permissions

        FROM auth.roles r

        WHERE r.is_active = TRUE

        ORDER BY r.role_name ASC
    `);

  return result.rows.map((role) => ({
    id: String(role.id),
    roleCode: role.role_code,
    roleName: role.role_name,
    description: role.description,
    isSystem: role.is_system,
    isActive: role.is_active,
    userCount: Number(role.user_count),
    permissions: role.permissions || [],
  }));
}

// =========================================
// GET USER DETAIL
// =========================================

async function getUserById(userId) {
  const id = normalizeId(userId);

  const result = await pool.query(
    `
        SELECT
            u.id,
            u.email,
            u.username,
            u.first_name,
            u.last_name,
            u.is_active,
            u.is_verified,
            u.must_change_password,
            u.last_login_at,
            u.created_at,

            rr.phone,
            rr.department,
            rr.position_title,

            COALESCE((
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
            ), '[]'::jsonb) AS roles

        FROM auth.users u

        LEFT JOIN LATERAL (
            SELECT
                phone,
                department,
                position_title
            FROM auth.registration_requests
            WHERE user_id = u.id
            ORDER BY created_at DESC
            LIMIT 1
        ) rr ON TRUE

        WHERE u.id = $1

    `,
    [id],
  );

  if (!result.rowCount) {
    throw createError("USER_NOT_FOUND", "User not found", 404);
  }

  const user = result.rows[0];

  return {
    id: String(user.id),
    email: user.email,
    username: user.username,
    firstName: user.first_name || "",
    lastName: user.last_name || "",
    phone: user.phone || "",
    department: user.department || "",
    positionTitle: user.position_title || "",
    isActive: user.is_active,
    isVerified: user.is_verified,
    mustChangePassword: user.must_change_password,
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
    roles: user.roles || [],
  };
}

// =========================================
// CREATE USER
// =========================================

async function createUser(data, adminId) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createError("VALIDATION_ERROR", "Invalid user data");
  }

  const firstName = String(data.firstName || "").trim();
  const lastName = String(data.lastName || "").trim();
  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  const username = String(data.username || "")
    .trim()
    .toLowerCase();

  const phone = String(data.phone || "").trim();
  const department = String(data.department || "").trim();
  const position = String(data.positionTitle || "").trim();

  if (!firstName || !lastName || !email || !username) {
    throw createError("VALIDATION_ERROR", "Please complete required fields");
  }

  if (
    firstName.length > 100 ||
    lastName.length > 100 ||
    phone.length > 30 ||
    department.length > 120 ||
    position.length > 120
  ) {
    throw createError("VALIDATION_ERROR", "Field length exceeded");
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError("VALIDATION_ERROR", "Invalid email address");
  }

  if (!/^[a-z0-9_.-]{3,64}$/.test(username)) {
    throw createError("VALIDATION_ERROR", "Invalid username");
  }

  if (
    typeof data.password !== "string" ||
    data.password !== data.confirmPassword
  ) {
    throw createError(
      "VALIDATION_ERROR",
      "Password confirmation does not match",
    );
  }

  try {
    validatePassword(data.password);
  } catch (error) {
    throw createError("VALIDATION_ERROR", error.message);
  }

  const roleCodes = normalizeRoleCodes(data.roleCodes || []);

  // Validate Application Access payload
  const applicationAccess = data.applicationAccess ?? {};

  if (
    !applicationAccess ||
    typeof applicationAccess !== "object" ||
    Array.isArray(applicationAccess)
  ) {
    throw createError("VALIDATION_ERROR", "Invalid application access");
  }

  const applicationEntries = Object.entries(applicationAccess).filter(
    ([, roleId]) => roleId !== "" && roleId !== null && roleId !== undefined,
  );

  const validDatabaseId = (value) => {
    if (!/^[1-9]\d{0,18}$/.test(String(value))) return false;

    try {
      return BigInt(value) <= 9223372036854775807n;
    } catch {
      return false;
    }
  };

  if (applicationEntries.length > 100) {
    throw createError("VALIDATION_ERROR", "Too many application assignments");
  }

  for (const [applicationId, roleId] of applicationEntries) {
    if (!validDatabaseId(applicationId) || !validDatabaseId(roleId)) {
      throw createError("VALIDATION_ERROR", "Invalid application or role ID");
    }
  }

  const passwordHash = await hashPassword(data.password);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Prevent duplicate email / username
    const lockKeys = [
      `admin-email:${email}`,
      `admin-username:${username}`,
    ].sort();

    for (const key of lockKeys) {
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1)::bigint)", [
        key,
      ]);
    }

    const duplicate = await client.query(
      `
            SELECT id
            FROM auth.users
            WHERE LOWER(email) = $1
               OR LOWER(username) = $2
            LIMIT 1
        `,
      [email, username],
    );

    if (duplicate.rowCount > 0) {
      throw createError(
        "DUPLICATE_USER",
        "Email or username already exists",
        409,
      );
    }

    // Validate main roles
    const roles = await client.query(
      `
            SELECT id, role_code
            FROM auth.roles
            WHERE role_code = ANY($1::varchar[])
              AND is_active = TRUE
              AND role_code <> 'super_admin'
        `,
      [roleCodes],
    );

    if (roles.rowCount !== roleCodes.length) {
      throw createError("INVALID_ROLES", "One or more roles are invalid");
    }

    // Validate selected applications
    let applicationRoles = [];

    if (applicationEntries.length > 0) {
      const applicationIds = applicationEntries.map(([id]) => id);
      const applicationRoleIds = applicationEntries.map(([, id]) => id);

      const applicationsResult = await client.query(
        `
                SELECT id
                FROM auth.applications
                WHERE id = ANY($1::bigint[])
                  AND is_active = TRUE
            `,
        [applicationIds],
      );

      if (applicationsResult.rowCount !== applicationEntries.length) {
        throw createError(
          "INVALID_APPLICATIONS",
          "One or more applications are invalid or inactive",
        );
      }

      const applicationRolesResult = await client.query(
        `
                SELECT id
                FROM auth.roles
                WHERE id = ANY($1::bigint[])
                  AND is_active = TRUE
                  AND role_code <> 'super_admin'
            `,
        [applicationRoleIds],
      );

      const uniqueApplicationRoleIds = [
        ...new Set(applicationRoleIds.map(String)),
      ];

      if (applicationRolesResult.rowCount !== uniqueApplicationRoleIds.length) {
        throw createError(
          "INVALID_APPLICATION_ROLES",
          "One or more application roles are invalid",
        );
      }

      applicationRoles = applicationEntries.map(([applicationId, roleId]) => ({
        applicationId,
        roleId,
      }));
    }

    // Create user
    const created = await client.query(
      `
            INSERT INTO auth.users (
                staff_id,
                email,
                username,
                password_hash,
                first_name,
                last_name,
                is_active,
                is_verified,
                must_change_password,
                password_changed_at
            )
            VALUES (
    NULL,
    $1, $2, $3, $4, $5,
    TRUE,
    TRUE,
    FALSE,
    NOW()
)
            RETURNING id, email, username
        `,
      [email, username, passwordHash, firstName, lastName],
    );

    const user = created.rows[0];

    // Registration information
    await client.query(
      `
            INSERT INTO auth.registration_requests (
                user_id,
                phone,
                department,
                position_title,
                status,
                reviewed_by,
                reviewed_at
            )
            VALUES ($1, $2, $3, $4, 'approved', $5, NOW())
        `,
      [user.id, phone || null, department || null, position || null, adminId],
    );

    // Assign main roles
    for (const role of roles.rows) {
      await client.query(
        `
                INSERT INTO auth.user_roles (
                    user_id,
                    role_id,
                    assigned_by
                )
                VALUES ($1, $2, $3)
            `,
        [user.id, role.id, adminId],
      );
    }

    // Assign application access
    for (const assignment of applicationRoles) {
      await client.query(
        `
                INSERT INTO auth.user_application_access (
                    user_id,
                    application_id,
                    role_id,
                    granted_by,
                    is_active
                )
                VALUES ($1, $2, $3, $4, TRUE)
            `,
        [user.id, assignment.applicationId, assignment.roleId, adminId],
      );
    }

    await client.query("COMMIT");

    return {
      id: String(user.id),
      email: user.email,
      username: user.username,
      firstName,
      lastName,
      roles: roles.rows.map((role) => ({
        id: String(role.id),
        roleCode: role.role_code,
      })),
      applicationAccess: applicationRoles.map((item) => ({
        applicationId: String(item.applicationId),
        roleId: String(item.roleId),
      })),
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    if (error.code === "23505") {
      throw createError(
        "DUPLICATE_USER",
        "Email or username already exists",
        409,
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

// =========================================
// UPDATE USER
// =========================================

async function updateUser(userId, data) {
  const id = normalizeId(userId);

  const firstName = String(data.firstName || "").trim();
  const lastName = String(data.lastName || "").trim();

  const phone = String(data.phone || "").trim();
  const department = String(data.department || "").trim();
  const position = String(data.positionTitle || "").trim();

  if (
    !firstName ||
    !lastName ||
    firstName.length > 100 ||
    lastName.length > 100 ||
    phone.length > 30 ||
    department.length > 120 ||
    position.length > 120
  ) {
    throw createError("VALIDATION_ERROR", "Invalid user information");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
            UPDATE auth.users

            SET
                first_name = $1,
                last_name = $2,
                updated_at = NOW()

            WHERE id = $3

            RETURNING id
        `,
      [firstName, lastName, id],
    );

    if (!result.rowCount) {
      throw createError("USER_NOT_FOUND", "User not found", 404);
    }

    // Update registration information

    const registration = await client.query(
      `
            UPDATE auth.registration_requests

            SET
                phone = $1,
                department = $2,
                position_title = $3,
                updated_at = NOW()

            WHERE user_id = $4

            RETURNING id
        `,
      [phone || null, department || null, position || null, id],
    );

    // Create registration record if not exists

    if (!registration.rowCount) {
      await client.query(
        `
                INSERT INTO auth.registration_requests (
                    user_id,
                    phone,
                    department,
                    position_title,
                    status
                )
                VALUES ($1, $2, $3, $4, 'approved')
            `,
        [id, phone || null, department || null, position || null],
      );
    }

    await client.query("COMMIT");

    return { id };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// =========================================
// UPDATE USER STATUS
// =========================================

async function updateUserStatus(userId, isActive, adminId) {
  const id = normalizeId(userId);

  if (typeof isActive !== "boolean") {
    throw createError("VALIDATION_ERROR", "Invalid account status");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
            SELECT pg_advisory_xact_lock(918273645)
        `);

    const target = await client.query(
      `
            SELECT
                u.id,

                EXISTS (
                    SELECT 1
                    FROM auth.user_roles ur
                    JOIN auth.roles r
                        ON r.id = ur.role_id
                    WHERE ur.user_id = u.id
                    AND r.role_code = 'super_admin'
                ) AS is_super_admin

            FROM auth.users u

            WHERE u.id = $1

            FOR UPDATE
        `,
      [id],
    );

    if (!target.rowCount) {
      throw createError("USER_NOT_FOUND", "User not found", 404);
    }

    if (!isActive && target.rows[0].is_super_admin) {
      const count = await client.query(`
                SELECT COUNT(DISTINCT u.id)::int AS total

                FROM auth.users u

                JOIN auth.user_roles ur
                    ON ur.user_id = u.id

                JOIN auth.roles r
                    ON r.id = ur.role_id

                WHERE r.role_code = 'super_admin'
                  AND u.is_active = TRUE
                  AND u.is_verified = TRUE
            `);

      if (count.rows[0].total <= 1) {
        throw createError(
          "LAST_SUPER_ADMIN",
          "Cannot deactivate the last Super Admin",
          403,
        );
      }
    }

    await client.query(
      `
            UPDATE auth.users

            SET
                is_active = $1,
                updated_at = NOW()

            WHERE id = $2
        `,
      [isActive, id],
    );

    // Revoke all sessions when disabled

    if (!isActive) {
      await client.query(
        `
                UPDATE auth.sessions

                SET revoked_at = NOW()

                WHERE user_id = $1
                  AND revoked_at IS NULL
            `,
        [id],
      );
    }

    await client.query("COMMIT");

    return {
      id,
      isActive,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// =========================================
// ASSIGN USER ROLES
// =========================================

async function assignUserRoles(userId, roleCodes, adminId) {
  const id = normalizeId(userId);
  const codes = normalizeRoleCodes(roleCodes);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
            SELECT pg_advisory_xact_lock(918273645)
        `);

    const target = await client.query(
      `
            SELECT id
            FROM auth.users
            WHERE id = $1
            FOR UPDATE
        `,
      [id],
    );

    if (!target.rowCount) {
      throw createError("USER_NOT_FOUND", "User not found", 404);
    }

    const current = await client.query(
      `
            SELECT r.role_code

            FROM auth.user_roles ur

            JOIN auth.roles r
                ON r.id = ur.role_id

            WHERE ur.user_id = $1
        `,
      [id],
    );

    const hasSuperAdmin = current.rows.some(
      (item) => item.role_code === "super_admin",
    );

    if (hasSuperAdmin) {
      throw createError(
        "SUPER_ADMIN_PROTECTED",
        "Super Admin roles cannot be modified here",
        403,
      );
    }

    const roles = await client.query(
      `
            SELECT id, role_code

            FROM auth.roles

            WHERE role_code = ANY($1::varchar[])
              AND is_active = TRUE
              AND role_code <> 'super_admin'
        `,
      [codes],
    );

    if (roles.rowCount !== codes.length) {
      throw createError("INVALID_ROLES", "One or more roles are invalid");
    }

    // Remove old roles

    await client.query(
      `
            DELETE FROM auth.user_roles
            WHERE user_id = $1
        `,
      [id],
    );

    // Assign new roles

    for (const role of roles.rows) {
      await client.query(
        `
                INSERT INTO auth.user_roles (
                    user_id,
                    role_id,
                    assigned_by
                )
                VALUES ($1, $2, $3)
            `,
        [id, role.id, adminId],
      );
    }

    // Revoke sessions to refresh permissions

    await client.query(
      `
            UPDATE auth.sessions

            SET revoked_at = NOW()

            WHERE user_id = $1
              AND revoked_at IS NULL
        `,
      [id],
    );

    await client.query("COMMIT");

    return {
      id,
      roles: codes,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// =========================================
// EXPORT
// =========================================

module.exports = {
  getUsers,
  getUserStats,
  getRoles,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  assignUserRoles,
};
