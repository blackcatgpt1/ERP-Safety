"use strict";

const {
    authenticateSession
} = require("./sessionMiddleware");

// =========================================
// CHECK PERMISSION
// =========================================

async function requirePermission(req, permission) {

    const auth = await authenticateSession(req);

    if (!auth.success) {
        return auth;
    }

    // Super Admin เข้าถึงทุก Permission
    // รวมถึง Module ใหม่ในอนาคต

    if (auth.user.isSuperAdmin === true) {
        return auth;
    }

    const permissions = auth.user.permissions || [];

    if (!permissions.includes(permission)) {

        return {
            success: false,
            statusCode: 403,
            message: "Permission denied"
        };
    }

    return auth;
}

// =========================================
// SUPER ADMIN ONLY
// =========================================

async function requireSuperAdmin(req) {

    const auth = await authenticateSession(req);

    if (!auth.success) {
        return auth;
    }

    if (auth.user.isSuperAdmin !== true) {

        return {
            success: false,
            statusCode: 403,
            message: "Super Admin access required"
        };
    }

    return auth;
}

module.exports = {
    requirePermission,
    requireSuperAdmin
};