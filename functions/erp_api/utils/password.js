"use strict";

const argon2 = require("argon2");

const PASSWORD_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    hashLength: 32
};

function validatePassword(password) {

    if (typeof password !== "string") {
        throw new Error("Invalid password");
    }

    if (password.length < 12) {
        throw new Error(
            "Password must contain at least 12 characters"
        );
    }

    if (Buffer.byteLength(password, "utf8") > 256) {
        throw new Error("Password is too long");
    }

    return true;
}

async function hashPassword(password) {

    validatePassword(password);

    return argon2.hash(password, PASSWORD_OPTIONS);
}

async function verifyPassword(hash, password) {

    if (!hash || typeof password !== "string") {
        return false;
    }

    if (Buffer.byteLength(password, "utf8") > 256) {
        return false;
    }

    try {
        return await argon2.verify(hash, password);
    } catch {
        return false;
    }
}

module.exports = {
    validatePassword,
    hashPassword,
    verifyPassword
};