"use strict";

const {
    requirePermission
} = require("./permissionMiddleware");

async function requireAdmin(req) {
    return requirePermission(req, "crm.view");
}

module.exports = {
    requireAdmin
};