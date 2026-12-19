"use strict";

const controller = require(
    "../controllers/localAuthController"
);

const registrationController = require(
    "../controllers/registrationController"
);

async function localAuthRoutes(req, res, path) {

    // =====================================
    // REGISTER
    // =====================================

    if (
        req.method === "POST" &&
        path === "/auth/local/register"
    ) {
        await registrationController.register(req, res);
        return true;
    }

    // =====================================
    // LOGIN CHALLENGE
    // =====================================

    if (
        req.method === "POST" &&
        path === "/auth/local/login/challenge"
    ) {
        await controller.loginChallenge(req, res);
        return true;
    }

    // =====================================
    // LOGIN
    // =====================================

    if (
        req.method === "POST" &&
        path === "/auth/local/login"
    ) {
        await controller.login(req, res);
        return true;
    }

    // =====================================
    // LOGOUT
    // =====================================

    if (
        req.method === "POST" &&
        path === "/auth/local/logout"
    ) {
        await controller.logout(req, res);
        return true;
    }

    // =====================================
    // CURRENT USER
    // =====================================

    if (
        req.method === "GET" &&
        path === "/auth/local/me"
    ) {
        await controller.me(req, res);
        return true;
    }

    // =====================================
    // PERMISSIONS
    // =====================================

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