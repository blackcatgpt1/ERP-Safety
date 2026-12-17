"use strict";

const adminService = require("../services/adminService");

const { requireSuperAdmin } = require("../middleware/permissionMiddleware");

const { authenticate } = require("../middleware/authMiddleware");

// =========================================
// RESPONSE
// =========================================

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });

  return res.end(JSON.stringify(data));
}

// =========================================
// AUTHORIZATION
// =========================================

async function authorizeAdmin(req, res) {
  const auth = await requireSuperAdmin(req);

  if (!auth.success) {
    sendJSON(res, auth.statusCode || 401, {
      success: false,
      message: auth.message,
    });

    return false;
  }

  return true;
}

// =========================================
// CURRENT USER (LEGACY)
// เก็บฟังก์ชันเดิมไว้
// =========================================

async function getCurrentUser(req, res) {
  const auth = await authenticate(req);

  if (!auth.success) {
    return sendJSON(res, auth.statusCode || 401, {
      success: false,
      message: auth.message,
    });
  }

  const user = auth.user;

  return sendJSON(res, 200, {
    success: true,

    data: {
      userId: String(user.user_id),
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email_id,
      role: user.role_details?.role_name,
      status: user.status,
      confirmed: user.is_confirmed,

      isAdmin: user.role_details?.role_name === "App Administrator",
    },
  });
}

// =========================================
// GET USERS
// =========================================

async function getUsers(req, res) {
  if (!(await authorizeAdmin(req, res))) {
    return;
  }

  try {
    const url = new URL(req.url, "http://localhost");

    const result = await adminService.getUsers({
      search: url.searchParams.get("search") || "",

      status: url.searchParams.get("status") || "all",

      role: url.searchParams.get("role") || "",

      page: url.searchParams.get("page") || 1,

      limit: url.searchParams.get("limit") || 20,
    });

    return sendJSON(res, 200, {
      success: true,

      data: result.items,

      pagination: result.pagination,
    });
  } catch (error) {
    console.error("[ADMIN GET USERS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,

      message: "Unable to retrieve users",
    });
  }
}

// =========================================
// GET USER STATISTICS
// =========================================

async function getUserStats(req, res) {
  if (!(await authorizeAdmin(req, res))) {
    return;
  }

  try {
    const stats = await adminService.getUserStats();

    return sendJSON(res, 200, {
      success: true,

      data: stats,
    });
  } catch (error) {
    console.error("[ADMIN USER STATS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,

      message: "Unable to retrieve user statistics",
    });
  }
}

// =========================================
// GET ROLES
// =========================================

async function getRoles(req, res) {
  if (!(await authorizeAdmin(req, res))) {
    return;
  }

  try {
    const roles = await adminService.getRoles();

    return sendJSON(res, 200, {
      success: true,

      data: roles,
    });
  } catch (error) {
    console.error("[ADMIN GET ROLES]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,

      message: "Unable to retrieve roles",
    });
  }
}

// =========================================
// EXPORT
// =========================================

module.exports = {
  getCurrentUser,

  getUsers,

  getUserStats,

  getRoles,
};
