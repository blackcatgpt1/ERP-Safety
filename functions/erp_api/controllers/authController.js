"use strict";

const {
    authenticate
} = require("../middleware/authMiddleware");

async function getCurrentUser(req, res) {
    const auth = await authenticate(req);

    res.writeHead(
        auth.success ? 200 : auth.statusCode,
        {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        }
    );

    if (!auth.success) {
        return res.end(JSON.stringify({
            success: false,
            message: auth.message
        }));
    }

    const user = auth.user;

    return res.end(JSON.stringify({
        success: true,
        data: {
            userId: String(user.user_id),
            firstName: user.first_name,
            lastName: user.last_name,
            email: user.email_id,
            role: user.role_details?.role_name,
            status: user.status,
            confirmed: user.is_confirmed,
            isAdmin:
                user.role_details?.role_name ===
                "App Administrator"
        }
    }));
}

module.exports = {
    getCurrentUser
};