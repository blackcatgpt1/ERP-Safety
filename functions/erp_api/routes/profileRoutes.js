"use strict";

const pool = require("../config/postgres");

const sharp = require("sharp");

const {
    authenticateSession
} = require("../middleware/sessionMiddleware");

const fail = (status, message) =>
    Object.assign(new Error(message), { status });

function validId(value) {
    return /^[1-9]\d{0,18}$/.test(value) &&
        BigInt(value) <= 9223372036854775807n;
}

function send(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(JSON.stringify(data));
}

async function readBody(req) {
    if (
        String(req.headers["content-type"] || "")
            .split(";")[0].trim() !== "application/json"
    ) {
        throw fail(415, "JSON required");
    }

    const chunks = [];
    let size = 0;

    const maxSize = 3 * 1024 * 1024;

    for await (const chunk of req) {
        size += chunk.length;

        if (size > maxSize) {
            throw fail(413, "Image too large");
        }

        chunks.push(chunk);
    }

    try {
        return JSON.parse(
            Buffer.concat(chunks).toString("utf8")
        );
    } catch {
        throw fail(400, "Invalid JSON");
    }
}

async function profileRoutes(req, res, path) {

    if (!/^\/profile\/(?:avatar|avatars)(?:\/|$)/.test(path)) {
        return false;
    }

    try {
        // ตรวจสอบบัญชีผู้ใช้งาน

        const auth = await authenticateSession(req);

        if (!auth.success) {
            throw fail(401, "Authentication required");
        }

        const me = String(auth.user.id);

        if (!validId(me)) {
            throw fail(401, "Invalid user");
        }

        const active = await pool.query(`
            SELECT id
            FROM auth.users
            WHERE id = $1
              AND is_active
              AND is_verified
        `, [me]);

        if (!active.rowCount) {
            throw fail(403, "Account unavailable");
        }

        // ========================================
        // GET ALL AVATAR VERSIONS
        // ========================================

        if (
            path === "/profile/avatars/versions" &&
            req.method === "GET"
        ) {
            const result = await pool.query(`
                SELECT
                    a.user_id::text AS "userId",
                    a.version::text AS version,
                    a.image IS NOT NULL AS "hasAvatar"
                FROM auth.user_avatars a
                JOIN auth.users u ON u.id = a.user_id
                WHERE u.is_active AND u.is_verified
            `);

            send(res, 200, {
                success: true,
                data: result.rows
            });

            return true;
        }

        // ========================================
        // GET USER AVATAR
        // ========================================

        const match =
            /^\/profile\/avatars\/([0-9]+)$/.exec(path);

        if (match && req.method === "GET") {

            const userId = match[1];

            if (!validId(userId)) {
                throw fail(400, "Invalid user identifier");
            }

            const result = await pool.query(`
                SELECT a.image
                FROM auth.user_avatars a
                JOIN auth.users u
                    ON u.id = a.user_id
                WHERE a.user_id = $1
                  AND a.image IS NOT NULL
                  AND u.is_active
                  AND u.is_verified
            `, [userId]);

            if (!result.rowCount) {
                throw fail(404, "Avatar not found");
            }

            const image = result.rows[0].image;

            res.writeHead(200, {
                "Content-Type": "image/webp",
                "Content-Length": image.length,
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff"
            });

            res.end(image);

            return true;
        }

        // ========================================
        // UPDATE OR REMOVE OWN AVATAR
        // ========================================

        if (
            path === "/profile/avatar" &&
            req.method === "POST"
        ) {

            const origins = (
                process.env.AUTH_ALLOWED_ORIGINS ||
                "http://127.0.0.1:3001,http://localhost:3001"
            )
                .split(",")
                .map(value => value.trim());

            if (!origins.includes(req.headers.origin)) {
                throw fail(403, "Origin not allowed");
            }

            const input = await readBody(req);

            let image = null;

            if (input.action === "upload") {

                if (
                    typeof input.image !== "string" ||
                    !/^[A-Za-z0-9+/]+={0,2}$/.test(input.image)
                ) {
                    throw fail(400, "Invalid image");
                }

                const buffer = Buffer.from(
                    input.image,
                    "base64"
                );

                if (buffer.length > 2 * 1024 * 1024) {
                    throw fail(413, "Image exceeds 2 MB");
                }

                try {
                    const source = sharp(buffer, {
                        limitInputPixels: 16000000
                    });

                    const metadata = await source.metadata();

                    if (
                        !["jpeg", "png", "webp"]
                            .includes(metadata.format)
                    ) {
                        throw new Error("Unsupported image");
                    }

                    image = await source
                        .rotate()
                        .resize(256, 256, {
                            fit: "cover"
                        })
                        .webp({
                            quality: 85
                        })
                        .toBuffer();

                } catch {
                    throw fail(400, "Invalid or unsupported image");
                }

                if (image.length > 262144) {
                    throw fail(413, "Processed image too large");
                }

            } else if (input.action !== "remove") {

                throw fail(400, "Invalid action");
            }

            const result = await pool.query(`
                INSERT INTO auth.user_avatars (
                    user_id,
                    image
                )
                VALUES ($1, $2)

                ON CONFLICT (user_id)
                DO UPDATE SET
                    image = EXCLUDED.image,
                    version = auth.user_avatars.version + 1,
                    updated_at = NOW()

                RETURNING
                    user_id::text AS "userId",
                    version::text AS version,
                    image IS NOT NULL AS "hasAvatar"
            `, [me, image]);

            send(res, 200, {
                success: true,
                data: result.rows[0]
            });

            return true;
        }

        throw fail(404, "Profile endpoint not found");

    } catch (error) {

        const status = error.status || 500;

        if (status >= 500) {
            console.error(
                "Profile API:",
                error.code || error.name
            );
        }

        send(res, status, {
            success: false,
            message: status >= 500
                ? "Unable to process profile request"
                : error.message
        });

        return true;
    }
}

module.exports = profileRoutes;