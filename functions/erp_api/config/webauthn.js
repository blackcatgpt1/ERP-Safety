"use strict";

const rpName = "Safety ERP";

const rpID = process.env.WEBAUTHN_RP_ID;

const origin = process.env.WEBAUTHN_ORIGIN;

function getWebAuthnConfig() {
    if (!rpID || !origin) {
        throw new Error("WEBAUTHN_NOT_CONFIGURED");
    }

    const url = new URL(origin);

    if (url.hostname !== rpID) {
        throw new Error("INVALID_WEBAUTHN_CONFIG");
    }

    if (
        url.protocol !== "https:" &&
        url.hostname !== "localhost"
    ) {
        throw new Error("WEBAUTHN_REQUIRES_HTTPS");
    }

    return {
        rpName,
        rpID,
        origin,
        challengeTimeout: 300000,
        userVerification: "required",
        attestationType: "direct",
        authenticatorSelection: {
            authenticatorAttachment: "cross-platform",
            residentKey: "required",
            userVerification: "required",
        },
    };
}

module.exports = {
    getWebAuthnConfig,
};