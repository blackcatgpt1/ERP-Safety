"use strict";

const net = require("node:net");

const passkeyService = require("../services/passkeyService");
const authService = require("../services/localAuthService");

const {
    SESSION_COOKIE_NAME,
    getSessionToken,
    authenticateSession,
} = require("../middleware/sessionMiddleware");

const {
    getWebAuthnConfig,
} = require("../config/webauthn");

const CHALLENGE_COOKIE = "safety_webauthn_challenge";
const COOKIE_PATH = "/server/erp_api/";

// =========================================
// ERROR HANDLING
// =========================================

function fail(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
}

// =========================================
// JSON RESPONSE
// =========================================

function sendJSON(res, statusCode, data, headers = {}) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...headers,
    });

    res.end(JSON.stringify(data));
}

// =========================================
// READ REQUEST BODY
// =========================================

async function readBody(req) {
    const contentType = req.headers["content-type"] || "";

    if (
        contentType.split(";")[0].trim().toLowerCase()
        !== "application/json"
    ) {
        fail("Invalid content type", 415);
    }

    const chunks = [];
    let size = 0;

    for await (const chunk of req) {
        const buffer = Buffer.from(chunk);

        size += buffer.length;

        if (size > 131072) {
            fail("Request body too large", 413);
        }

        chunks.push(buffer);
    }

    let body;

    try {
        body = JSON.parse(
            Buffer.concat(chunks).toString("utf8")
        );
    } catch {
        fail("Invalid request body");
    }

    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        fail("Invalid request body");
    }

    return body;
}

// =========================================
// FEATURE FLAG & ORIGIN VALIDATION
// =========================================

function validateRequest(req) {
    if (process.env.WEBAUTHN_ENABLED !== "true") {
        fail("Security Key authentication is disabled", 503);
    }

    const config = getWebAuthnConfig();

    if (req.headers.origin !== config.origin) {
        fail("Origin not allowed", 403);
    }
}

// =========================================
// CLIENT METADATA
// =========================================

function getMetadata(req) {
    const address = req.socket?.remoteAddress;

    return {
        ip: net.isIP(address || "") ? address : null,

        userAgent: String(
            req.headers["user-agent"] || ""
        ).slice(0, 1024),
    };
}

// =========================================
// COOKIE MANAGEMENT
// =========================================

function isSecure() {
    return (
        process.env.NODE_ENV === "production" ||
        process.env.AUTH_COOKIE_SECURE === "true"
    );
}

function createSessionCookie(token, expiresAt) {
    return [
        `${SESSION_COOKIE_NAME}=${token}`,
        "HttpOnly",
        "SameSite=Strict",
        `Path=${COOKIE_PATH}`,
        `Expires=${new Date(expiresAt).toUTCString()}`,
        isSecure() ? "Secure" : null,
    ].filter(Boolean).join("; ");
}

function createChallengeCookie(challengeId) {
    return [
        `${CHALLENGE_COOKIE}=${challengeId}`,
        "HttpOnly",
        "SameSite=Strict",
        `Path=${COOKIE_PATH}auth/passkey/`,
        "Max-Age=300",
        isSecure() ? "Secure" : null,
    ].filter(Boolean).join("; ");
}

function clearChallengeCookie() {
    return [
        `${CHALLENGE_COOKIE}=`,
        "HttpOnly",
        "SameSite=Strict",
        `Path=${COOKIE_PATH}auth/passkey/`,
        "Max-Age=0",
        isSecure() ? "Secure" : null,
    ].filter(Boolean).join("; ");
}

function getChallengeCookie(req) {
    const cookies = String(
        req.headers.cookie || ""
    ).split(";");

    for (const cookie of cookies) {
        const index = cookie.indexOf("=");

        if (index < 0) continue;

        const name = cookie.slice(0, index).trim();
        const value = cookie.slice(index + 1).trim();

        if (name === CHALLENGE_COOKIE) {
            return isUUID(value) ? value : null;
        }
    }

    return null;
}

function isUUID(value) {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(value);
}

// =========================================
// REQUIRE AUTHENTICATION
// =========================================

async function requireSession(req) {
    const auth = await authenticateSession(req);

    if (!auth.success) {
        fail(
            "Authentication required",
            auth.statusCode || 401
        );
    }

    return auth;
}

// =========================================
// PASSWORD REAUTHENTICATION
// =========================================

async function reauthenticate(req, auth, password) {
    if (
        typeof password !== "string" ||
        !password ||
        Buffer.byteLength(password, "utf8") > 256
    ) {
        fail("Current password is required");
    }

    // ใช้ระบบตรวจสอบรหัสผ่านและ Account Lockout เดิม

    const result = await authService.login(
        auth.user.email || auth.user.username,
        password,
        getMetadata(req)
    );

    if (!result.success) {
        fail("Reauthentication failed", 401);
    }

    // ยกเลิก Session ชั่วคราวที่เกิดจากการตรวจสอบรหัสผ่าน

    await authService.logout(result.token);

    if (
        String(result.user.id) !== String(auth.user.id)
    ) {
        fail("Reauthentication failed", 403);
    }
}

// =========================================
// ERROR RESPONSE
// =========================================

function handleError(res, error, headers = {}) {
    console.error(
        "Passkey Error:",
        error.code || error.name
    );

    const allowedStatuses = [
        400, 401, 403, 413, 415, 429, 503,
    ];

    const status = allowedStatuses.includes(
        error.statusCode
    )
        ? error.statusCode
        : 500;

    return sendJSON(
        res,
        status,
        {
            success: false,

            message: status === 401 || status === 403
                ? "Authentication or authorization failed"
                : status === 503
                    ? "Security Key service unavailable"
                    : status === 500
                        ? "Unable to process Security Key request"
                        : "Invalid request",
        },
        headers
    );
}

// =========================================
// POST REGISTRATION OPTIONS
// =========================================

async function registrationOptions(req, res) {
    try {
        validateRequest(req);

        const auth = await requireSession(req);
        const body = await readBody(req);

        // ต้องยืนยันรหัสผ่านอีกครั้งก่อนลงทะเบียนกุญแจ

        await reauthenticate(
            req,
            auth,
            body.password
        );

        const result =
            await passkeyService.registrationOptions(
                auth.user,
                auth.sessionId
            );

        return sendJSON(res, 200, {
            success: true,
            data: result,
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// POST REGISTRATION VERIFY
// =========================================

async function registrationVerify(req, res) {
    try {
        validateRequest(req);

        const auth = await requireSession(req);
        const body = await readBody(req);

        if (
            !isUUID(body.challengeId) ||
            !body.response ||
            typeof body.response !== "object"
        ) {
            fail("Invalid registration request");
        }

        const result =
            await passkeyService.registerSecurityKey(
                auth.user,
                auth.sessionId,
                body.challengeId,
                body.response,
                body.deviceName
            );

        return sendJSON(res, 201, {
            success: true,
            message: "Security Key registered",
            data: result,
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// POST AUTHENTICATION OPTIONS
// =========================================

async function authenticationOptions(req, res) {
    try {
        validateRequest(req);

        await readBody(req);

        const result =
            await passkeyService.authenticationOptions();

        // เก็บ Challenge ID ใน HttpOnly Cookie
        // ไม่ส่ง Challenge ID ผ่าน JavaScript

        return sendJSON(
            res,
            200,
            {
                success: true,
                data: result.options,
            },
            {
                "Set-Cookie": createChallengeCookie(
                    result.challengeId
                ),
            }
        );

    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// POST AUTHENTICATION VERIFY
// =========================================

async function authenticationVerify(req, res) {
    try {
        validateRequest(req);

        const body = await readBody(req);

        const challengeId = getChallengeCookie(req);

        if (
            !challengeId ||
            !body.response ||
            typeof body.response !== "object"
        ) {
            fail("Invalid authentication request", 401);
        }

        const result =
            await passkeyService.authenticateSecurityKey(
                challengeId,
                body.response,
                getMetadata(req)
            );

        const previousToken = getSessionToken(req);

        if (
            previousToken &&
            previousToken !== result.token
        ) {
            try {
                await authService.logout(previousToken);
            } catch (error) {
                await authService.logout(result.token);
                throw error;
            }
        }

        return sendJSON(
            res,
            200,
            {
                success: true,
                message: "Security Key login successful",
                data: {
                    expiresAt: result.expiresAt,
                },
            },
            {
                "Set-Cookie": [
                    createSessionCookie(
                        result.token,
                        result.expiresAt
                    ),
                    clearChallengeCookie(),
                ],
            }
        );

    } catch (error) {
        return handleError(res, error, {
            "Set-Cookie": clearChallengeCookie(),
        });
    }
}

// =========================================
// GET SECURITY KEYS
// =========================================

async function getSecurityKeys(req, res) {
    try {
        if (process.env.WEBAUTHN_ENABLED !== "true") {
            fail("Security Key service unavailable", 503);
        }

        const auth = await requireSession(req);

        const keys = await passkeyService.getSecurityKeys(
            auth.user.id
        );

        return sendJSON(res, 200, {
            success: true,
            data: keys,
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// EXPORTS
// =========================================

module.exports = {
    registrationOptions,
    registrationVerify,
    authenticationOptions,
    authenticationVerify,
    getSecurityKeys,
};