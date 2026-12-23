"use strict";

const {
    authenticateSession
} = require("./sessionMiddleware");

// =========================================
// CHECK PERMISSION
// =========================================

function hasPermission(user, permission) {

    if (!user || typeof permission !== "string") {
        return false;
    }

    // Super Admin

    if (user.isSuperAdmin === true) {
        return true;
    }

    // =====================================
    // COMMUNICATION APPLICATION PERMISSION
    // =====================================

    if (permission.startsWith("communication.")) {

        if (!Array.isArray(user.applications)) {
            return false;
        }

        return user.applications.some(
            app =>
                app.app_code === "communication" &&
                Array.isArray(app.permissions) &&
                app.permissions.includes(permission)
        );
    }

    // =====================================
    // EXISTING GLOBAL PERMISSIONS
    // =====================================

    return (
        Array.isArray(user.permissions) &&
        user.permissions.includes(permission)
    );
}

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

    if (!hasPermission(auth.user, permission)) {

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
    hasPermission,
    requirePermission,
    requireSuperAdmin
};