"use strict";

const net = require("node:net");

const authService = require("../services/localAuthService");
const passwordTransport = require(
    "../services/passwordTransportService"
);

const {
  SESSION_COOKIE_NAME,
  getSessionToken,
  authenticateSession,
} = require("../middleware/sessionMiddleware");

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
// READ JSON BODY
// =========================================

async function readBody(req) {
  const contentType = req.headers["content-type"] || "";

  if (!contentType.includes("application/json")) {
    throw new Error("INVALID_BODY");
  }

  let body = "";

  for await (const chunk of req) {
    body += chunk.toString();

    if (Buffer.byteLength(body) > 16384) {
      throw new Error("BODY_TOO_LARGE");
    }
  }

  try {
    return JSON.parse(body);
  } catch {
    throw new Error("INVALID_BODY");
  }
}

// =========================================
// CSRF / ORIGIN VALIDATION
// =========================================

function validOrigin(req) {
  const allowedOrigins = (
    process.env.AUTH_ALLOWED_ORIGINS ||
    "http://127.0.0.1:3001,http://localhost:3001"
  )
    .split(",")
    .map((value) => value.trim());

  return allowedOrigins.includes(req.headers.origin);
}

// =========================================
// CLIENT METADATA
// =========================================

function getMetadata(req) {
  const address = req.socket?.remoteAddress;

  return {
    ip: net.isIP(address || "") ? address : null,

    userAgent: String(req.headers["user-agent"] || "").slice(0, 1024),
  };
}

// =========================================
// SESSION COOKIE
// =========================================

function createCookie(token, expiresAt) {
  const secure =
    process.env.AUTH_COOKIE_SECURE === "true" ||
    process.env.NODE_ENV === "production";

  return [
    `${SESSION_COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/server/erp_api/",
    `Expires=${new Date(expiresAt).toUTCString()}`,
    secure ? "Secure" : null,
  ]
    .filter(Boolean)
    .join("; ");
}

function clearCookie() {
  const secure =
    process.env.AUTH_COOKIE_SECURE === "true" ||
    process.env.NODE_ENV === "production";

  return [
    `${SESSION_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/server/erp_api/",
    "Max-Age=0",
    secure ? "Secure" : null,
  ]
    .filter(Boolean)
    .join("; ");
}

// =========================================
// POST LOGIN
// =========================================

// =========================================
// LOGIN ENCRYPTION CHALLENGE
// =========================================

async function loginChallenge(req, res) {

    if (!validOrigin(req)) {

        return sendJSON(res, 403, {
            success: false,
            message: "Origin not allowed",
        });

    }

    try {

        const body = await readBody(req);

        const data = passwordTransport.createChallenge(
            body?.identifier,
            req.headers.origin
        );

        return sendJSON(res, 200, {
            success: true,
            data,
        });

    } catch (error) {

        return sendJSON(
            res,
            error.message === "TOO_MANY_CHALLENGES" ? 429 : 400,
            {
                success: false,
                message: "Unable to create login challenge",
            }
        );

    }

}

async function login(req, res) {

    if (!validOrigin(req)) {
        return sendJSON(res, 403, {
            success: false,
            message: "Origin not allowed"
        });
    }

    try {

        const body = await readBody(req);

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            throw new Error("INVALID_BODY");
        }

        // =====================================
        // DECRYPT CURRENT PASSWORD
        // =====================================

        const decryptedPassword =
            passwordTransport.decryptPassword(
                body,
                req.headers.origin
            );

        // =====================================
        // DECRYPT NEW PASSWORD (FIRST LOGIN)
        // =====================================

        let newPassword;

        if (body.newPasswordEnvelope !== undefined) {

            const envelope = body.newPasswordEnvelope;

            if (
                !envelope ||
                typeof envelope !== "object" ||
                Array.isArray(envelope) ||
                envelope.identifier !== body.identifier
            ) {
                throw new Error(
                    "INVALID_LOGIN_ENVELOPE"
                );
            }

            newPassword =
                passwordTransport.decryptPassword(
                    envelope,
                    req.headers.origin
                );
        }

        // =====================================
        // AUTHENTICATE USER
        // =====================================

        const result = await authService.login(
            body.identifier,
            decryptedPassword,
            getMetadata(req),
            newPassword
        );

        // =====================================
        // LOGIN FAILED / PASSWORD CHANGE REQUIRED
        // =====================================

        if (!result.success) {

            return sendJSON(
                res,
                result.statusCode,
                {
                    success: false,
                    code: result.code,
                    message: result.message,
                    mustChangePassword:
                        result.mustChangePassword === true
                }
            );
        }

        // =====================================
        // LOGIN SUCCESS / CREATE COOKIE
        // =====================================

        return sendJSON(
            res,
            200,
            {
                success: true,
                message: "Login successful",
                data: {
                    user: result.user,
                    expiresAt: result.expiresAt
                }
            },
            {
                "Set-Cookie": createCookie(
                    result.token,
                    result.expiresAt
                )
            }
        );

    } catch (error) {

        if (
            error.message === "INVALID_BODY" ||
            error.message === "BODY_TOO_LARGE" ||
            error.message === "INVALID_LOGIN_ENVELOPE"
        ) {

            return sendJSON(res, 400, {
                success: false,
                message: "Invalid or expired login request"
            });
        }

        console.error(
            "Login Error:",
            error.code || error.name
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to sign in"
        });
    }
}

// =========================================
// POST LOGOUT
// =========================================

async function logout(req, res) {
  if (!validOrigin(req)) {
    return sendJSON(res, 403, {
      success: false,
      message: "Origin not allowed",
    });
  }

  try {
    const token = getSessionToken(req);

    await authService.logout(token);

    return sendJSON(
      res,
      200,
      {
        success: true,
        message: "Logout successful",
      },
      {
        "Set-Cookie": clearCookie(),
      },
    );
  } catch (error) {
    return sendJSON(res, 500, {
      success: false,
      message: "Unable to sign out",
    });
  }
}

// =========================================
// GET CURRENT USER
// =========================================

async function me(req, res) {
  const auth = await authenticateSession(req);

  if (!auth.success) {
    return sendJSON(res, auth.statusCode, {
      success: false,
      message: auth.message,
    });
  }

  return sendJSON(res, 200, {
    success: true,
    data: {
      user: auth.user,
      expiresAt: auth.expiresAt,
    },
  });
}

// =========================================
// GET PERMISSIONS
// =========================================

async function permissions(req, res) {

    const auth = await authenticateSession(req);

    if (!auth.success) {

        return sendJSON(res, auth.statusCode, {
            success: false,
            message: auth.message
        });
    }

    return sendJSON(res, 200, {
        success: true,
        data: {

            roles: auth.user.roles,

            isSuperAdmin: auth.user.isSuperAdmin,

            permissions: auth.user.permissions,

            applications:
                auth.user.applications || []
        }
    });
}

module.exports = {
  login,
  loginChallenge,
  logout,
  me,
  permissions,
};
