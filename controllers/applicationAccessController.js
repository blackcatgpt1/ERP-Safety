
"use strict";

const accessService = require("../services/applicationAccessService");
const { requireSuperAdmin } = require("../middleware/permissionMiddleware");

// =========================================
// RESPONSE
// =========================================

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(JSON.stringify(data));
}

// =========================================
// AUTHORIZATION
// =========================================

async function authorize(req, res) {
    const auth = await requireSuperAdmin(req);

    if (!auth.success) {
        sendJSON(res, auth.statusCode || 401, {
            success: false,
            message: auth.message
        });

        return null;
    }

    return auth;
}

// =========================================
// READ BODY
// =========================================

async function readBody(req) {
    let body = "";

    for await (const chunk of req) {
        body += chunk.toString();

        if (Buffer.byteLength(body) > 16384) {
            throw new Error("BODY_TOO_LARGE");
        }
    }

    try {
        const data = JSON.parse(body);

        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error("INVALID_BODY");
        }

        return data;
    } catch {
        throw new Error("INVALID_BODY");
    }
}

// =========================================
// VALIDATE ID
// =========================================

function validId(value) {
    return (
        typeof value === "string" &&
        /^[1-9]\d{0,18}$/.test(value)
    );
}

// =========================================
// GET APPLICATIONS
// GET /admin/applications
// =========================================

async function getApplications(req, res) {
    if (!(await authorize(req, res))) return;

    try {
        const applications = await accessService.getApplications();

        return sendJSON(res, 200, {
            success: true,
            data: applications
        });
    } catch (error) {
        console.error("[APPLICATION LIST]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve applications"
        });
    }
}

// =========================================
// GET USERS
// GET /admin/application-access/users
// =========================================

async function getUsers(req, res) {
    if (!(await authorize(req, res))) return;

    try {
        const url = new URL(req.url, "http://localhost");
        const search = url.searchParams.get("search") || "";

        if (search.length > 100) {
            return sendJSON(res, 400, {
                success: false,
                message: "Search query is too long"
            });
        }

        const users = await accessService.getUsers(search);

        return sendJSON(res, 200, {
            success: true,
            data: users
        });
    } catch (error) {
        console.error("[APPLICATION USERS]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve users"
        });
    }
}

// =========================================
// GET USER APPLICATION ACCESS
// GET /admin/application-access/users/:id
// =========================================

async function getUserAccess(req, res, userId) {
    if (!(await authorize(req, res))) return;

    if (!validId(userId)) {
        return sendJSON(res, 400, {
            success: false,
            message: "Invalid user ID"
        });
    }

    try {
        const access = await accessService.getUserAccess(userId);

        return sendJSON(res, 200, {
            success: true,
            data: access
        });
    } catch (error) {
        console.error("[USER APPLICATION ACCESS]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve user access"
        });
    }
}

// =========================================
// GET APPLICATION USERS
// GET /admin/applications/:id/users
// =========================================

async function getApplicationUsers(req, res, applicationId) {
    if (!(await authorize(req, res))) return;

    if (!validId(applicationId)) {
        return sendJSON(res, 400, {
            success: false,
            message: "Invalid application ID"
        });
    }

    try {
        const users = await accessService.getApplicationUsers(applicationId);

        return sendJSON(res, 200, {
            success: true,
            data: users
        });
    } catch (error) {
        console.error("[APPLICATION MEMBERS]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve application members"
        });
    }
}

// =========================================
// GRANT ACCESS
// POST /admin/application-access
// =========================================

async function grantAccess(req, res) {
    const auth = await authorize(req, res);
    if (!auth) return;

    try {
        const body = await readBody(req);

        const { userId, applicationId, roleId } = body;

        if (
            !validId(String(userId ?? "")) ||
            !validId(String(applicationId ?? "")) ||
            !validId(String(roleId ?? ""))
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Invalid user, application or role ID"
            });
        }

        const result = await accessService.grantAccess({
            userId: String(userId),
            applicationId: String(applicationId),
            roleId: String(roleId),
            grantedBy: String(auth.user.id)
        });

        return sendJSON(res, 200, {
            success: true,
            message: "Application access granted successfully",
            data: result
        });

    } catch (error) {
        const knownErrors = {
            USER_NOT_FOUND_OR_INACTIVE: 404,
            APPLICATION_NOT_FOUND_OR_INACTIVE: 404,
            ROLE_NOT_FOUND_OR_INACTIVE: 404,
            BODY_TOO_LARGE: 413,
            INVALID_BODY: 400
        };

        const status = knownErrors[error.message];

        if (status) {
            return sendJSON(res, status, {
                success: false,
                message: error.message
            });
        }

        console.error("[GRANT APPLICATION ACCESS]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to grant application access"
        });
    }
}

// =========================================
// REVOKE ACCESS
// DELETE /admin/application-access/:userId/:applicationId
// =========================================

async function revokeAccess(req, res, userId, applicationId) {
    if (!(await authorize(req, res))) return;

    if (!validId(userId) || !validId(applicationId)) {
        return sendJSON(res, 400, {
            success: false,
            message: "Invalid user or application ID"
        });
    }

    try {
        const result = await accessService.revokeAccess({
            userId,
            applicationId
        });

        return sendJSON(res, 200, {
            success: true,
            message: "Application access revoked successfully",
            data: result
        });

    } catch (error) {
        if (error.message === "ACCESS_NOT_FOUND") {
            return sendJSON(res, 404, {
                success: false,
                message: "Application access not found"
            });
        }

        console.error("[REVOKE APPLICATION ACCESS]", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to revoke application access"
        });
    }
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
