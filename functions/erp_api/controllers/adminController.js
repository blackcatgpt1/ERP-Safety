"use strict";

const adminService = require("../services/adminService");

const {
    requireSuperAdmin
} = require("../middleware/permissionMiddleware");

const { authenticate } = require("../middleware/authMiddleware");

// =========================================
// RESPONSE
// =========================================

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    return res.end(JSON.stringify(data));
}

// =========================================
// AUTHORIZATION
// =========================================

async function authorizeAdmin(req, res) {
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
// ERROR HANDLER
// =========================================

function handleError(res, error) {
    if (
        error.message === "INVALID_BODY" ||
        error.message === "BODY_TOO_LARGE"
    ) {
        return sendJSON(res, 400, {
            success: false,
            message: "Invalid request body"
        });
    }

    if (error.code === "VALIDATION_ERROR") {
        return sendJSON(res, 400, {
            success: false,
            message: error.message
        });
    }

    if (error.code === "DUPLICATE_USER") {
        return sendJSON(res, 409, {
            success: false,
            message: error.message
        });
    }

    if (error.statusCode) {
        return sendJSON(res, error.statusCode, {
            success: false,
            message: error.message
        });
    }

    console.error(
        "[ADMIN ERROR]",
        error.code || error.name
    );

    return sendJSON(res, 500, {
        success: false,
        message: "Administration operation failed"
    });
}

// =========================================
// GET CURRENT USER (LEGACY)
// =========================================

async function getCurrentUser(req, res) {
    const auth = await authenticate(req);

    if (!auth.success) {
        return sendJSON(res, auth.statusCode || 401, {
            success: false,
            message: auth.message
        });
    }

    const user = auth.user;

    return sendJSON(res, 200, {
        success: true,
        data: {
            userId: String(user.user_id),
            firstName: user.first_name,
            lastName: user.last_name,
            email: user.email_id,
            role: user.role_details?.role_name,
            status: user.status,
            confirmed: user.is_confirmed,
            isAdmin: user.role_details?.role_name === "App Administrator"
        }
    });
}

// =========================================
// GET USERS
// =========================================

async function getUsers(req, res) {
    if (!(await authorizeAdmin(req, res))) return;

    try {
        const url = new URL(req.url, "http://localhost");

        const result = await adminService.getUsers({
            search: url.searchParams.get("search") || "",
            status: url.searchParams.get("status") || "all",
            role: url.searchParams.get("role") || "",
            page: url.searchParams.get("page") || 1,
            limit: url.searchParams.get("limit") || 20
        });

        return sendJSON(res, 200, {
            success: true,
            data: result.items,
            pagination: result.pagination
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// GET USER STATS
// =========================================

async function getUserStats(req, res) {
    if (!(await authorizeAdmin(req, res))) return;

    try {
        const stats = await adminService.getUserStats();

        return sendJSON(res, 200, {
            success: true,
            data: stats
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// GET ROLES
// =========================================

async function getRoles(req, res) {
    if (!(await authorizeAdmin(req, res))) return;

    try {
        const roles = await adminService.getRoles();

        return sendJSON(res, 200, {
            success: true,
            data: roles
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// GET USER DETAIL
// =========================================

async function getUserById(req, res, id) {
    if (!(await authorizeAdmin(req, res))) return;

    try {
        const user = await adminService.getUserById(id);

        return sendJSON(res, 200, {
            success: true,
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// CREATE USER
// =========================================

async function createUser(req, res) {
    const auth = await authorizeAdmin(req, res);
    if (!auth) return;

    try {
        const body = await readBody(req);

        const result = await adminService.createUser(
            body,
            auth.user.id
        );

        return sendJSON(res, 201, {
            success: true,
            message: "User created successfully",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// UPDATE USER
// =========================================

async function updateUser(req, res, id) {
    if (!(await authorizeAdmin(req, res))) return;

    try {
        const body = await readBody(req);

        const result = await adminService.updateUser(id, body);

        return sendJSON(res, 200, {
            success: true,
            message: "User updated successfully",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// UPDATE USER STATUS
// =========================================

async function updateUserStatus(req, res, id) {
    const auth = await authorizeAdmin(req, res);
    if (!auth) return;

    try {
        const body = await readBody(req);

        const result = await adminService.updateUserStatus(
            id,
            body.isActive,
            auth.user.id
        );

        return sendJSON(res, 200, {
            success: true,
            message: "User status updated",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// =========================================
// ASSIGN USER ROLES
// =========================================

async function assignUserRoles(req, res, id) {

    const { requireSuperAdmin } = require(
        "../middleware/permissionMiddleware"
    );

    // Validate request origin

    const allowedOrigins = (
        process.env.AUTH_ALLOWED_ORIGINS ||
        "http://127.0.0.1:3001,http://localhost:3001"
    )
        .split(",")
        .map(value => value.trim());

    if (!allowedOrigins.includes(req.headers.origin)) {

        return sendJSON(res, 403, {
            success: false,
            message: "Origin not allowed"
        });
    }

    // Super Admin only

    const auth = await requireSuperAdmin(req);

    if (!auth.success) {

        return sendJSON(res, auth.statusCode, {
            success: false,
            message: auth.message
        });
    }

    try {

        const body = await readBody(req);

        if (!Array.isArray(body?.roleCodes)) {

            return sendJSON(res, 400, {
                success: false,
                message: "Invalid roles"
            });
        }

        const result = await adminService.assignUserRoles(
            id,
            body.roleCodes,
            auth.user.id
        );

        return sendJSON(res, 200, {
            success: true,
            message: "User roles updated",
            data: result
        });

    } catch (error) {

        return handleError(res, error);

    }
}

module.exports = {
    getCurrentUser,
    getUsers,
    getUserStats,
    getRoles,
    getUserById,
    createUser,
    updateUser,
    updateUserStatus,
    assignUserRoles
};