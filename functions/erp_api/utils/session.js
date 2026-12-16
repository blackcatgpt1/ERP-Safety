"use strict";

const crypto = require("crypto");

const SESSION_DURATION_HOURS = 8;

function generateSessionToken() {

    return crypto.randomBytes(32).toString("hex");
}

function hashSessionToken(token) {

    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

function getSessionExpiry() {

    const expiresAt = new Date();

    expiresAt.setTime(
        expiresAt.getTime() +
        SESSION_DURATION_HOURS * 60 * 60 * 1000
    );

    return expiresAt;
}

module.exports = {
    SESSION_DURATION_HOURS,
    generateSessionToken,
    hashSessionToken,
    getSessionExpiry
};