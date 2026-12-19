"use strict";

const controller = require(
    "../controllers/passkeyController"
);

async function passkeyRoutes(req, res, path) {

    // REGISTRATION OPTIONS

    if (
        req.method === "POST" &&
        path === "/auth/passkey/register/options"
    ) {
        await controller.registrationOptions(req, res);
        return true;
    }

    // REGISTRATION VERIFY

    if (
        req.method === "POST" &&
        path === "/auth/passkey/register/verify"
    ) {
        await controller.registrationVerify(req, res);
        return true;
    }

    // AUTHENTICATION OPTIONS

    if (
        req.method === "POST" &&
        path === "/auth/passkey/login/options"
    ) {
        await controller.authenticationOptions(req, res);
        return true;
    }

    // AUTHENTICATION VERIFY

    if (
        req.method === "POST" &&
        path === "/auth/passkey/login/verify"
    ) {
        await controller.authenticationVerify(req, res);
        return true;
    }

    // LIST SECURITY KEYS

    if (
        req.method === "GET" &&
        path === "/auth/passkey/keys"
    ) {
        await controller.getSecurityKeys(req, res);
        return true;
    }

    return false;
}

module.exports = passkeyRoutes;