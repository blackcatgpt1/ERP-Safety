"use strict";

const adminController = require("../controllers/adminController");

// =========================================
// ADMIN ROUTES
// =========================================

async function adminRoutes(req, res, path) {
  // GET USERS
  if (req.method === "GET" && path === "/admin/users") {
    await adminController.getUsers(req, res);
    return true;
  }

  // GET USER STATISTICS
  if (req.method === "GET" && path === "/admin/users/stats") {
    await adminController.getUserStats(req, res);
    return true;
  }

  // GET ROLES
  if (req.method === "GET" && path === "/admin/roles") {
    await adminController.getRoles(req, res);
    return true;
  }

  return false;
}

// =========================================
// EXPORT
// =========================================

module.exports = adminRoutes;
