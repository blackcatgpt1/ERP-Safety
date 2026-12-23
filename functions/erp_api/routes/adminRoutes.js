"use strict";

const adminController = require("../controllers/adminController");
const accessRoutes = require("../controllers/accessController");

const applicationAccessController = require("../controllers/applicationAccessController");

const applicationAccessEditor = require(
    "../controllers/applicationAccessController"
);

async function adminRoutes(req, res, path) {
    
    // =========================================
// UPDATE USER APPLICATION ACCESS
// =========================================

const updateApplicationMatch = path.match(
    /^\/admin\/application-access\/users\/(\d+)$/
);

if (
    req.method === "PUT" &&
    updateApplicationMatch
) {

    await applicationAccessEditor
        .updateUserApplicationAccess(
            req,
            res,
            updateApplicationMatch[1]
        );

    return true;
}

  if (await accessRoutes(req, res, path)) return true;

  // =====================================
  // USER STATISTICS
  // =====================================

  if (req.method === "GET" && path === "/admin/users/stats") {
    await adminController.getUserStats(req, res);
    return true;
  }

  // =====================================
  // USER LIST
  // =====================================

  if (req.method === "GET" && path === "/admin/users") {
    await adminController.getUsers(req, res);
    return true;
  }

  // =====================================
  // CREATE USER
  // =====================================

  if (req.method === "POST" && path === "/admin/users") {
    await adminController.createUser(req, res);
    return true;
  }

  // =========================================
  // UPDATE USER APPLICATION ACCESS
  // =========================================

  const editApplicationAccessMatch = path.match(
    /^\/admin\/application-access\/users\/(\d+)$/
);

if (editApplicationAccessMatch) {

    const userId = editApplicationAccessMatch[1];

    if (req.method === "GET") {

        await applicationAccessController.getUserAccess(
            req,
            res,
            userId
        );

        return true;
    }

    if (req.method === "PUT") {

        await applicationAccessController
            .updateUserApplicationAccess(
                req,
                res,
                userId
            );

        return true;
    }
}

  if (editApplicationAccessMatch && req.method === "PUT") {
    await applicationAccessController.updateUserApplicationAccess(
      req,
      res,
      editApplicationAccessMatch[1],
    );

    return true;
  }

  // =====================================
  // USER DETAIL / UPDATE
  // =====================================

  const userMatch = path.match(/^\/admin\/users\/(\d+)$/);

  if (userMatch) {
    const id = userMatch[1];

    if (req.method === "GET") {
      await adminController.getUserById(req, res, id);
      return true;
    }

    if (req.method === "PUT") {
      await adminController.updateUser(req, res, id);
      return true;
    }
  }

  // =====================================
  // UPDATE USER STATUS
  // =====================================

  const statusMatch = path.match(/^\/admin\/users\/(\d+)\/status$/);

  if (statusMatch && req.method === "PATCH") {
    await adminController.updateUserStatus(req, res, statusMatch[1]);

    return true;
  }

  // =====================================
  // ASSIGN USER ROLES
  // =====================================

  const rolesMatch = path.match(/^\/admin\/users\/(\d+)\/roles$/);

  if (rolesMatch && req.method === "PUT") {
    await adminController.assignUserRoles(req, res, rolesMatch[1]);

    return true;
  }

  // =====================================
  // ROLE LIST
  // =====================================

  if (req.method === "GET" && path === "/admin/roles") {
    await adminController.getRoles(req, res);
    return true;
  }

  // =====================================
  // APPLICATION MANAGEMENT
  // =====================================

  // GET APPLICATIONS
  if (req.method === "GET" && path === "/admin/applications") {
    await applicationAccessController.getApplications(req, res);
    return true;
  }

  // GET USERS FOR APPLICATION ASSIGNMENT
  if (req.method === "GET" && path === "/admin/application-access/users") {
    await applicationAccessController.getUsers(req, res);
    return true;
  }

  // GET USER APPLICATION ACCESS
  const userAccessMatch = path.match(
    /^\/admin\/application-access\/users\/([1-9]\d{0,18})$/,
  );

  if (req.method === "GET" && userAccessMatch) {
    await applicationAccessController.getUserAccess(
      req,
      res,
      userAccessMatch[1],
    );
    return true;
  }

  // GET APPLICATION MEMBERS
  const applicationUsersMatch = path.match(
    /^\/admin\/applications\/([1-9]\d{0,18})\/users$/,
  );

  if (req.method === "GET" && applicationUsersMatch) {
    await applicationAccessController.getApplicationUsers(
      req,
      res,
      applicationUsersMatch[1],
    );
    return true;
  }

  // GRANT OR UPDATE APPLICATION ACCESS
  if (req.method === "POST" && path === "/admin/application-access") {
    await applicationAccessController.grantAccess(req, res);
    return true;
  }

  // REVOKE APPLICATION ACCESS
  const revokeMatch = path.match(
    /^\/admin\/application-access\/([1-9]\d{0,18})\/([1-9]\d{0,18})$/,
  );

  if (req.method === "DELETE" && revokeMatch) {
    await applicationAccessController.revokeAccess(
      req,
      res,
      revokeMatch[1],
      revokeMatch[2],
    );
    return true;
  }

  return false;
}

module.exports = adminRoutes;
