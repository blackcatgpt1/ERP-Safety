"use strict";

const pool = require("../config/postgres");

const {
    verifyPassword,
    hashPassword
} = require("../utils/password");

const {
    generateSessionToken,
    hashSessionToken,
    getSessionExpiry
} = require("../utils/session");

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

// ใช้ลดความแตกต่างของเวลาตอบกลับ
// ระหว่างบัญชีที่มีอยู่และไม่มีอยู่
let dummyHashPromise;

function getDummyHash() {
    if (!dummyHashPromise) {
        dummyHashPromise = hashPassword(
            require("crypto").randomBytes(32).toString("hex")
        );
    }

    return dummyHashPromise;
}

// =========================================
// GET USER ACCESS
// =========================================

async function getUserAccess(userId, db = pool) {

    const rolesResult = await db.query(`
        SELECT DISTINCT
            r.role_code,
            r.role_name
        FROM auth.user_roles ur
        JOIN auth.roles r
            ON r.id = ur.role_id
        WHERE ur.user_id = $1
          AND r.is_active = TRUE
    `, [userId]);

    const roles = rolesResult.rows;

    const isSuperAdmin = roles.some(
        role => role.role_code === "super_admin"
    );

    const permissionsResult = await db.query(`
        SELECT DISTINCT
            p.permission_code
        FROM auth.user_roles ur

        JOIN auth.roles r
            ON r.id = ur.role_id

        JOIN auth.role_permissions rp
            ON rp.role_id = r.id

        JOIN auth.permissions p
            ON p.id = rp.permission_id

        WHERE ur.user_id = $1
          AND r.is_active = TRUE
          AND p.is_active = TRUE

        ORDER BY p.permission_code
    `, [userId]);

    return {
        roles,
        isSuperAdmin,
        permissions: isSuperAdmin
            ? ["*"]
            : permissionsResult.rows.map(
                item => item.permission_code
            )
    };
}

// =========================================
// LOGIN HISTORY
// =========================================

async function logLogin(
    db,
    userId,
    identifier,
    success,
    reason,
    metadata = {}
) {

    await db.query(`
        INSERT INTO auth.login_history (
            user_id,
            login_identifier,
            ip_address,
            user_agent,
            is_success,
            failure_reason
        )
        VALUES ($1, $2, $3, $4, $5, $6)
    `, [
        userId,
        identifier,
        metadata.ip || null,
        metadata.userAgent || null,
        success,
        reason
    ]);
}

// =========================================
// LOGIN
// =========================================

async function login(identifier, password, metadata = {}) {

    if (
        typeof identifier !== "string" ||
        typeof password !== "string" ||
        !identifier.trim() ||
        !password ||
        identifier.length > 254 ||
        Buffer.byteLength(password, "utf8") > 256
    ) {
        return {
            success: false,
            statusCode: 400,
            message: "Invalid login information"
        };
    }

    identifier = identifier.trim().toLowerCase();

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        const result = await client.query(`
            SELECT
                id,
                staff_id,
                email,
                username,
                password_hash,
                first_name,
                last_name,
                avatar_url,
                is_active,
                is_verified,
                must_change_password,
                failed_login_attempts,
                locked_until

            FROM auth.users

            WHERE email = $1
               OR username = $1

            FOR UPDATE
        `, [identifier]);

        const user = result.rows.length === 1
            ? result.rows[0]
            : null;

        const invalidLogin = {
            success: false,
            statusCode: 401,
            message: "Invalid email, username or password"
        };

        if (!user) {

            await verifyPassword(
                await getDummyHash(),
                password
            );

            await logLogin(
                client,
                null,
                identifier,
                false,
                "USER_NOT_FOUND",
                metadata
            );

            await client.query("COMMIT");

            return invalidLogin;
        }

        const passwordValid = await verifyPassword(
            user.password_hash,
            password
        );

        if (
            user.locked_until &&
            new Date(user.locked_until) > new Date()
        ) {

            await logLogin(
                client,
                user.id,
                identifier,
                false,
                "ACCOUNT_LOCKED",
                metadata
            );

            await client.query("COMMIT");

            return invalidLogin;
        }

        if (!user.is_active || !user.is_verified) {

            await logLogin(
                client,
                user.id,
                identifier,
                false,
                "ACCOUNT_UNAVAILABLE",
                metadata
            );

            await client.query("COMMIT");

            return invalidLogin;
        }

        if (!passwordValid) {

            const previousAttempts =
                user.locked_until &&
                new Date(user.locked_until) <= new Date()
                    ? 0
                    : Number(user.failed_login_attempts);

            const attempts = previousAttempts + 1;

            const lockedUntil =
                attempts >= MAX_FAILED_ATTEMPTS
                    ? new Date(
                        Date.now() +
                        LOCK_DURATION_MINUTES * 60000
                    )
                    : null;

            await client.query(`
                UPDATE auth.users

                SET
                    failed_login_attempts = $1,
                    locked_until = $2,
                    updated_at = NOW()

                WHERE id = $3
            `, [
                attempts,
                lockedUntil,
                user.id
            ]);

            await logLogin(
                client,
                user.id,
                identifier,
                false,
                "INVALID_PASSWORD",
                metadata
            );

            await client.query("COMMIT");

            return invalidLogin;
        }

        // ยังไม่มี Change Password API
        // จึงไม่อนุญาตให้บัญชีที่ต้องเปลี่ยนรหัสผ่านเข้าใช้งาน

        if (user.must_change_password) {

            await client.query("COMMIT");

            return {
                success: false,
                statusCode: 403,
                message: "Password change required"
            };
        }

        // CREATE SESSION

        const token = generateSessionToken();
        const tokenHash = hashSessionToken(token);
        const expiresAt = getSessionExpiry();

        await client.query(`
            INSERT INTO auth.sessions (
                user_id,
                session_token_hash,
                ip_address,
                user_agent,
                expires_at
            )
            VALUES ($1, $2, $3, $4, $5)
        `, [
            user.id,
            tokenHash,
            metadata.ip || null,
            metadata.userAgent || null,
            expiresAt
        ]);

        await client.query(`
            UPDATE auth.users

            SET
                failed_login_attempts = 0,
                locked_until = NULL,
                last_login_at = NOW(),
                updated_at = NOW()

            WHERE id = $1
        `, [user.id]);

        await logLogin(
            client,
            user.id,
            identifier,
            true,
            null,
            metadata
        );

        const access = await getUserAccess(
            user.id,
            client
        );

        await client.query("COMMIT");

        return {
            success: true,
            token,
            expiresAt,

            user: {
                id: user.id,
                staff_id: user.staff_id,
                email: user.email,
                username: user.username,
                first_name: user.first_name,
                last_name: user.last_name,
                avatar_url: user.avatar_url,
                ...access
            }
        };

    } catch (error) {

        await client.query("ROLLBACK").catch(() => {});

        throw error;

    } finally {

        client.release();
    }
}

// =========================================
// GET CURRENT SESSION
// =========================================

async function getSession(token) {

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return null;
    }

    const tokenHash = hashSessionToken(token);

    const result = await pool.query(`
        SELECT
            s.id AS session_id,
            s.expires_at,

            u.id,
            u.staff_id,
            u.email,
            u.username,
            u.first_name,
            u.last_name,
            u.avatar_url

        FROM auth.sessions s

        JOIN auth.users u
            ON u.id = s.user_id

        WHERE s.session_token_hash = $1
          AND s.revoked_at IS NULL
          AND s.expires_at > NOW()
          AND u.is_active = TRUE
          AND u.is_verified = TRUE
          AND u.must_change_password = FALSE
    `, [tokenHash]);

    if (result.rowCount === 0) {
        return null;
    }

    const {
        session_id,
        expires_at,
        ...user
    } = result.rows[0];

    const access = await getUserAccess(user.id);

    await pool.query(`
        UPDATE auth.sessions
        SET last_activity_at = NOW()
        WHERE id = $1
          AND revoked_at IS NULL
    `, [session_id]);

    return {
        sessionId: session_id,
        expiresAt: expires_at,
        user: {
            ...user,
            ...access
        }
    };
}

// =========================================
// LOGOUT
// =========================================

async function logout(token) {

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return;
    }

    await pool.query(`
        UPDATE auth.sessions

        SET revoked_at = NOW()

        WHERE session_token_hash = $1
          AND revoked_at IS NULL
    `, [
        hashSessionToken(token)
    ]);
}

module.exports = {
    login,
    logout,
    getSession,
    getUserAccess
};