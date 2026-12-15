"use strict";

const adminController = require(
    "../controllers/adminController"
);

async function adminRoutes(req, res, path) {

    if (
        req.method === "GET" &&
        path === "/admin/users"
    ) {
        await adminController.getUsers(req, res);
        return true;
    }

    return false;
}

module.exports = adminRoutes;