"use strict";

const catalyst = require("zcatalyst-sdk-node");

async function getUsers(req) {
    const app = catalyst.initialize(req, {
        scope: "admin"
    });

    const users = await app
        .userManagement()
        .getAllUsers();

    return users.map((user) => ({
        userId: String(user.user_id),
        firstName: user.first_name || "",
        lastName: user.last_name || "",
        email: user.email_id || "",
        role: user.role_details?.role_name || "",
        status: user.status,
        confirmed: user.is_confirmed === true,
        createdTime: user.created_time || ""
    }));
}

module.exports = {
    getUsers
};