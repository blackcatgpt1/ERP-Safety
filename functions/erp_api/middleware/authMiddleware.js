"use strict";

const catalyst = require("zcatalyst-sdk-node");

async function authenticate(req) {
    try {
        const app = catalyst.initialize(req, {
            scope: "user"
        });

        const user = await app
            .userManagement()
            .getCurrentUser();

        if (!user || !user.user_id) {
            return {
                success: false,
                statusCode: 401,
                message: "Authentication required"
            };
        }

        if (
            user.status !== "ACTIVE" ||
            user.is_confirmed !== true
        ) {
            return {
                success: false,
                statusCode: 403,
                message: "Account is not active or confirmed"
            };
        }

        return {
            success: true,
            user
        };

    } catch (error) {
        return {
            success: false,
            statusCode: 401,
            message: "Authentication required"
        };
    }
}

module.exports = {
    authenticate
};