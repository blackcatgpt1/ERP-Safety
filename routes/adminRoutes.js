const applicationAccessController = require("../controllers/applicationAccessController");


  // =========================================
  // APPLICATION MANAGEMENT
  // =========================================

  if (
    req.method === "GET" &&
    path === "/admin/applications"
  ) {
    await applicationAccessController.getApplications(req, res);
    return true;
  }

  // GET USERS FOR APPLICATION ASSIGNMENT

  if (
    req.method === "GET" &&
    path === "/admin/application-access/users"
  ) {
    await applicationAccessController.getUsers(req, res);
    return true;
  }

  // GET USER APPLICATION ACCESS

  const userAccessMatch = path.match(
    /^\/admin\/application-access\/users\/([1-9]\d{0,18})$/
  );

  if (
    req.method === "GET" &&
    userAccessMatch
  ) {
    await applicationAccessController.getUserAccess(
      req,
      res,
      userAccessMatch[1]
    );

    return true;
  }

  // GET APPLICATION MEMBERS

  const applicationUsersMatch = path.match(
    /^\/admin\/applications\/([1-9]\d{0,18})\/users$/
  );

  if (
    req.method === "GET" &&
    applicationUsersMatch
  ) {
    await applicationAccessController.getApplicationUsers(
      req,
      res,
      applicationUsersMatch[1]
    );

    return true;
  }

  // GRANT APPLICATION ACCESS

  if (
    req.method === "POST" &&
    path === "/admin/application-access"
  ) {
    await applicationAccessController.grantAccess(req, res);
    return true;
  }

  // REVOKE APPLICATION ACCESS

  const revokeMatch = path.match(
    /^\/admin\/application-access\/([1-9]\d{0,18})\/([1-9]\d{0,18})$/
  );

  if (
    req.method === "DELETE" &&
    revokeMatch
  ) {
    await applicationAccessController.revokeAccess(
      req,
      res,
      revokeMatch[1],
      revokeMatch[2]
    );

    return true;
  }
