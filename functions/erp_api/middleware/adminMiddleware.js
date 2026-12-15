"use strict";

const { authenticate } = require("./authMiddleware");

async function requireAdmin(req) {
    const auth = await authenticate(req);

    if (!auth.success) {
        return auth;
    }

    const role = auth.user.role_details?.role_name;

    if (role !== "App Administrator") {
        return {
            success: false,
            statusCode: 403,
            message: "Administrator access required"
        };
    }

    return auth;
}

module.exports = {
    requireAdmin
};