"use strict";

const controller = require(
    "../controllers/localAuthController"
);

async function localAuthRoutes(req, res, path) {

    if (
        req.method === "POST" &&
        path === "/auth/local/login"
    ) {

        await controller.login(req, res);
        return true;
    }

    if (
        req.method === "POST" &&
        path === "/auth/local/logout"
    ) {

        await controller.logout(req, res);
        return true;
    }

    if (
        req.method === "GET" &&
        path === "/auth/local/me"
    ) {

        await controller.me(req, res);
        return true;
    }

    if (
        req.method === "GET" &&
        path === "/auth/local/permissions"
    ) {

        await controller.permissions(req, res);
        return true;
    }

    return false;
}

module.exports = localAuthRoutes;