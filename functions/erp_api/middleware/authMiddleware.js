"use strict";

const {
    authenticateSession
} = require("./sessionMiddleware");

async function authenticate(req) {
    const auth = await authenticateSession(req);

    if (!auth.success) {
        return auth;
    }

    const user = auth.user;
    const roles = user.roles || [];

    const isAdmin =
        user.isSuperAdmin === true ||
        roles.some(role => role.role_code === "admin");

    return {
        ...auth,
        user: {
            ...user,

            // Legacy API compatibility
            user_id: user.id,
            email_id: user.email,
            status: "ACTIVE",
            is_confirmed: true,

            role_details: {
                role_name: isAdmin
                    ? "App Administrator"
                    : roles[0]?.role_name || "Employee"
            }
        }
    };
}

module.exports = {
    authenticate
};