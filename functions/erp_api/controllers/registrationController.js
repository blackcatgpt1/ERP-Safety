"use strict";

const registrationService = require(
    "../services/registrationService"
);

function sendJSON(res, statusCode, data) {

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(JSON.stringify(data));
}

async function readBody(req) {

    const contentType = req.headers["content-type"] || "";

    if (!contentType.includes("application/json")) {
        throw new Error("INVALID_BODY");
    }

    let body = "";

    for await (const chunk of req) {

        body += chunk.toString();

        if (Buffer.byteLength(body) > 16384) {
            throw new Error("BODY_TOO_LARGE");
        }
    }

    try {
        return JSON.parse(body);
    } catch {
        throw new Error("INVALID_BODY");
    }
}

function validOrigin(req) {

    const allowedOrigins = (
        process.env.AUTH_ALLOWED_ORIGINS ||
        "http://127.0.0.1:3001,http://localhost:3001"
    ).split(",").map(value => value.trim());

    return allowedOrigins.includes(req.headers.origin);
}

async function register(req, res) {

    if (!validOrigin(req)) {

        return sendJSON(res, 403, {
            success: false,
            message: "Origin not allowed"
        });
    }

    try {

        const body = await readBody(req);

        const result = await registrationService.register(body);

        return sendJSON(res, 201, {

            success: true,

            message: "สมัครสมาชิกเรียบร้อย กรุณารอผู้ดูแลระบบอนุมัติ",

            data: {
                userId: String(result.id),
                username: result.username,
                email: result.email,
                status: result.status
            }

        });

    } catch (error) {

        if (
            error.message === "INVALID_BODY" ||
            error.message === "BODY_TOO_LARGE"
        ) {

            return sendJSON(res, 400, {
                success: false,
                message: "Invalid request body"
            });
        }

        if (error.code === "VALIDATION_ERROR") {

            return sendJSON(res, 400, {
                success: false,
                message: error.message
            });
        }

        if (error.code === "DUPLICATE_USER") {

            return sendJSON(res, 409, {
                success: false,
                message: error.message
            });
        }

        console.error(
            "Registration Error:",
            error.code || error.name
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to register account"
        });
    }
}

module.exports = {
    register
};
