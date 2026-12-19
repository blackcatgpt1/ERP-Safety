"use strict";

const {
    generateKeyPairSync,
    privateDecrypt,
    randomBytes,
    constants,
} = require("node:crypto");

// =========================================
// RSA KEY GENERATION
// =========================================

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 3072,
});

const exportedPublicKey = publicKey.export({
    type: "spki",
    format: "der",
}).toString("base64");

// =========================================
// CHALLENGE CONFIGURATION
// =========================================

const challenges = new Map();

const CHALLENGE_TIMEOUT = 60 * 1000;
const MAX_CHALLENGES = 1000;

// =========================================
// REMOVE EXPIRED CHALLENGES
// =========================================

function cleanupChallenges() {

    const now = Date.now();

    for (const [id, challenge] of challenges) {

        if (challenge.expiresAt <= now) {
            challenges.delete(id);
        }

    }

}

// =========================================
// CREATE LOGIN CHALLENGE
// =========================================

function createChallenge(identifier, origin) {

    if (
        typeof identifier !== "string" ||
        !identifier.trim() ||
        identifier.length > 254
    ) {
        throw new Error("INVALID_LOGIN_ENVELOPE");
    }

    cleanupChallenges();

    if (challenges.size >= MAX_CHALLENGES) {
        throw new Error("TOO_MANY_CHALLENGES");
    }

    const challengeId = randomBytes(32).toString("hex");

    challenges.set(challengeId, {
        identifier,
        origin,
        expiresAt: Date.now() + CHALLENGE_TIMEOUT,
    });

    return {
        challengeId,
        publicKey: exportedPublicKey,
        expiresIn: 60,
    };

}

// =========================================
// DECRYPT PASSWORD
// =========================================

function decryptPassword(body, origin) {

    if (
        !body ||
        typeof body.identifier !== "string" ||
        typeof body.challengeId !== "string" ||
        typeof body.encryptedPassword !== "string" ||
        Object.hasOwn(body, "password") ||
        !/^[a-f0-9]{64}$/.test(body.challengeId) ||
        !/^[A-Za-z0-9+/]{512}$/.test(body.encryptedPassword)
    ) {
        throw new Error("INVALID_LOGIN_ENVELOPE");
    }

    const {
        identifier,
        challengeId,
        encryptedPassword,
    } = body;

    const challenge = challenges.get(challengeId);

    // Validate challenge

    if (
        !challenge ||
        challenge.expiresAt <= Date.now() ||
        challenge.identifier !== identifier ||
        challenge.origin !== origin
    ) {
        throw new Error("INVALID_LOGIN_ENVELOPE");
    }

    // Prevent challenge replay

    challenges.delete(challengeId);

    // RSA-OAEP SHA-256 decryption

    try {

        const decrypted = privateDecrypt(
            {
                key: privateKey,
                padding: constants.RSA_PKCS1_OAEP_PADDING,
                oaepHash: "sha256",
                oaepLabel: Buffer.from(challengeId, "utf8"),
            },
            Buffer.from(encryptedPassword, "base64")
        );

        try {

            return decrypted.toString("utf8");

        } finally {

            decrypted.fill(0);

        }

    } catch {

        throw new Error("INVALID_LOGIN_ENVELOPE");

    }

}

// =========================================
// EXPORT SERVICE
// =========================================

module.exports = {
    createChallenge,
    decryptPassword,
};