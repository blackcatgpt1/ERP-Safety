"use strict";

const localAuthService = require(
    "../services/localAuthService"
);

const SESSION_COOKIE_NAME = "safety_session";

function getSessionToken(req) {

    const header = req.headers.cookie || "";

    for (const part of header.split(";")) {

        const index = part.indexOf("=");

        if (index < 0) {
            continue;
        }

        const name = part.slice(0, index).trim();
        const value = part.slice(index + 1).trim();

        if (name === SESSION_COOKIE_NAME) {

            if (/^[a-f0-9]{64}$/.test(value)) {
                return value;
            }

            return null;
        }
    }

    return null;
}

async function authenticateSession(req) {

    const token = getSessionToken(req);

    if (!token) {
        return {
            success: false,
            statusCode: 401,
            message: "Authentication required"
        };
    }

    try {

        const session =
            await localAuthService.getSession(token);

        if (!session) {
            return {
                success: false,
                statusCode: 401,
                message: "Session expired or invalid"
            };
        }

        return {
            success: true,
            user: session.user,
            sessionId: session.sessionId,
            expiresAt: session.expiresAt
        };

    } catch (error) {

        console.error(
            "Session Error:",
            error.code || error.name
        );

        return {
            success: false,
            statusCode: 500,
            message: "Unable to validate session"
        };
    }
}

module.exports = {
    SESSION_COOKIE_NAME,
    getSessionToken,
    authenticateSession
};