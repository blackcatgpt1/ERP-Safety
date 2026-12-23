"use strict";

const accessService = require("../services/applicationAccessService");

const { requireSuperAdmin } = require("../middleware/permissionMiddleware");

// =========================================
// JSON RESPONSE
// =========================================

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });

  res.end(JSON.stringify(data));
}

// =========================================
// SUPER ADMIN AUTHORIZATION
// =========================================

async function authorize(req, res) {
  const auth = await requireSuperAdmin(req);

  if (!auth.success) {
    sendJSON(res, auth.statusCode || 401, {
      success: false,
      message: auth.message,
    });

    return null;
  }

  return auth;
}

// =========================================
// READ JSON BODY
// =========================================

async function readBody(req) {
  const contentType = req.headers["content-type"] || "";

  if (!contentType.includes("application/json")) {
    throw new Error("INVALID_BODY");
  }

  let body = "";

  for await (const chunk of req) {
    body += chunk.toString();

    if (Buffer.byteLength(body) > 16384) {
      throw new Error("BODY_TOO_LARGE");
    }
  }

  try {
    const data = JSON.parse(body);

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_BODY");
    }

    return data;
  } catch {
    throw new Error("INVALID_BODY");
  }
}

// =========================================
// VALIDATE DATABASE ID
// =========================================

function validId(value) {
  if (!/^[1-9]\d{0,18}$/.test(String(value ?? ""))) {
    return false;
  }

  try {
    return BigInt(value) <= 9223372036854775807n;
  } catch {
    return false;
  }
}

// =========================================
// GET APPLICATIONS
// GET /admin/applications
// =========================================

async function getApplications(req, res) {
  if (!(await authorize(req, res))) return;

  try {
    const data = await accessService.getApplications();

    return sendJSON(res, 200, {
      success: true,
      data,
    });
  } catch (error) {
    console.error("[APPLICATIONS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to retrieve applications",
    });
  }
}

// =========================================
// GET USERS
// GET /admin/application-access/users
// =========================================

async function getUsers(req, res) {
  if (!(await authorize(req, res))) return;

  try {
    const url = new URL(req.url, "http://localhost");
    const search = url.searchParams.get("search") || "";

    if (search.length > 100) {
      return sendJSON(res, 400, {
        success: false,
        message: "Search query is too long",
      });
    }

    const data = await accessService.getUsers(search);

    return sendJSON(res, 200, {
      success: true,
      data,
    });
  } catch (error) {
    console.error("[APPLICATION USERS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to retrieve users",
    });
  }
}

// =========================================
// GET USER APPLICATION ACCESS
// GET /admin/application-access/users/:id
// =========================================

async function getUserAccess(req, res, userId) {

    if (!(await authorize(req, res))) return;

    if (!validId(userId)) {

        return sendJSON(res, 400, {
            success: false,
            message: "Invalid user ID"
        });
    }

    try {

        const [data, applicationAccess] =
            await Promise.all([

                accessService.getUserAccess(userId),

                accessService.getApplicationAccessForEdit(userId)

            ]);

        return sendJSON(res, 200, {
            success: true,
            data,
            applicationAccess
        });

    } catch (error) {

        console.error(
            "[USER ACCESS]",
            error.code || error.message
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve user access"
        });
    }
}

// =========================================
// GET APPLICATION MEMBERS
// GET /admin/applications/:id/users
// =========================================

async function getApplicationUsers(req, res, applicationId) {
  if (!(await authorize(req, res))) return;

  if (!validId(applicationId)) {
    return sendJSON(res, 400, {
      success: false,
      message: "Invalid application ID",
    });
  }

  try {
    const data = await accessService.getApplicationUsers(applicationId);

    return sendJSON(res, 200, {
      success: true,
      data,
    });
  } catch (error) {
    console.error("[APPLICATION MEMBERS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to retrieve application members",
    });
  }
}

// =========================================
// GRANT APPLICATION ACCESS
// POST /admin/application-access
// =========================================

async function grantAccess(req, res) {
  const auth = await authorize(req, res);

  if (!auth) return;

  try {
    const body = await readBody(req);

    const { userId, applicationId, roleId } = body;

    if (!validId(userId) || !validId(applicationId) || !validId(roleId)) {
      return sendJSON(res, 400, {
        success: false,
        message: "Invalid user, application or role ID",
      });
    }

    const result = await accessService.grantAccess({
      userId: String(userId),
      applicationId: String(applicationId),
      roleId: String(roleId),
      grantedBy: String(auth.user.id),
    });

    return sendJSON(res, 200, {
      success: true,
      message: "Application access granted successfully",
      data: result,
    });
  } catch (error) {
    const errors = {
      INVALID_BODY: 400,
      BODY_TOO_LARGE: 413,
      USER_NOT_FOUND_OR_INACTIVE: 404,
      APPLICATION_NOT_FOUND_OR_INACTIVE: 404,
      ROLE_NOT_FOUND_OR_INACTIVE: 404,
    };

    const status = errors[error.message];

    if (status) {
      return sendJSON(res, status, {
        success: false,
        message: error.message,
      });
    }

    console.error("[GRANT ACCESS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to grant application access",
    });
  }
}

// =========================================
// REVOKE APPLICATION ACCESS
// DELETE /admin/application-access/:userId/:applicationId
// =========================================

async function revokeAccess(req, res, userId, applicationId) {
  if (!(await authorize(req, res))) return;

  if (!validId(userId) || !validId(applicationId)) {
    return sendJSON(res, 400, {
      success: false,
      message: "Invalid user or application ID",
    });
  }

  try {
    const result = await accessService.revokeAccess({
      userId,
      applicationId,
    });

    return sendJSON(res, 200, {
      success: true,
      message: "Application access revoked successfully",
      data: result,
    });
  } catch (error) {
    if (error.message === "ACCESS_NOT_FOUND") {
      return sendJSON(res, 404, {
        success: false,
        message: "Application access not found",
      });
    }

    console.error("[REVOKE ACCESS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to revoke application access",
    });
  }
}

// =========================================
// UPDATE USER APPLICATION ACCESS
// PUT /admin/application-access/users/:id
// =========================================

async function updateUserApplicationAccess(req, res, userId) {
  // Validate request origin

  const allowedOrigins = (
    process.env.AUTH_ALLOWED_ORIGINS ||
    "http://127.0.0.1:3001,http://localhost:3001"
  )
    .split(",")
    .map((value) => value.trim());

  if (!allowedOrigins.includes(req.headers.origin)) {
    return sendJSON(res, 403, {
      success: false,
      message: "Origin not allowed",
    });
  }

  // Super Admin authorization

  const auth = await authorize(req, res);

  if (!auth) return;

  if (!validId(userId)) {
    return sendJSON(res, 400, {
      success: false,
      message: "Invalid user ID",
    });
  }

  try {
    const body = await readBody(req);

    const access = body.applicationAccess;

    // Validate application data

    if (!access || typeof access !== "object" || Array.isArray(access)) {
      return sendJSON(res, 400, {
        success: false,
        message: "Invalid application access data",
      });
    }

    const entries = Object.entries(access);

    if (entries.length > 100) {
      return sendJSON(res, 400, {
        success: false,
        message: "Too many applications",
      });
    }

    for (const [applicationId, roleId] of entries) {
      if (
        !validId(applicationId) ||
        (typeof roleId !== "string" && !Number.isSafeInteger(roleId)) ||
        !validId(roleId)
      ) {
        return sendJSON(res, 400, {
          success: false,
          message: "Invalid application or role ID",
        });
      }
    }

    const applicationAccess = Object.fromEntries(
      entries.map(([applicationId, roleId]) => [applicationId, String(roleId)]),
    );

    // Update application access

    const result = await accessService.updateUserApplicationAccess({
      userId: String(userId),
      applicationAccess,
      grantedBy: String(auth.user.id),
    });

    return sendJSON(res, 200, {
      success: true,
      message: "Application access updated successfully",
      data: result,
    });
  } catch (error) {
    const errors = {
      INVALID_BODY: 400,
      BODY_TOO_LARGE: 413,
      USER_NOT_FOUND_OR_INACTIVE: 404,
      APPLICATION_NOT_FOUND_OR_INACTIVE: 400,
      ROLE_NOT_FOUND_OR_INACTIVE: 400,
    };

    const status = errors[error.message];

    if (status) {
      return sendJSON(res, status, {
        success: false,
        message: error.message,
      });
    }

    console.error("[UPDATE APPLICATION ACCESS]", error.code || error.name);

    return sendJSON(res, 500, {
      success: false,
      message: "Unable to update application access",
    });
  }
}

// =========================================
// EXPORT
// =========================================

module.exports = {
  getApplications,
  getUsers,
  getUserAccess,
  getApplicationUsers,
  grantAccess,
  revokeAccess,
  updateUserApplicationAccess,
};
