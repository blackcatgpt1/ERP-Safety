"use strict";

const {
    requireSuperAdmin
} = require("./permissionMiddleware");

// =========================================
// ADMIN AUTHORIZATION
// =========================================

async function requireAdmin(req) {
    return requireSuperAdmin(req);
}

module.exports = {
    requireAdmin
};