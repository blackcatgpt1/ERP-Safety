"use strict";

const pool = require("../config/postgres");
const { authenticateSession } = require("../middleware/sessionMiddleware");
const { sendMail } = require("../services/mailService");

const fail = (status, message) =>
    Object.assign(new Error(message), { status });

async function readBody(req) {
    if (
        String(req.headers["content-type"] || "")
            .split(";")[0].trim() !== "application/json"
    ) {
        throw fail(415, "JSON required");
    }

    const chunks = [];
    let size = 0;

    for await (const chunk of req) {
        size += chunk.length;

        if (size > 262144) {
            throw fail(413, "Request too large");
        }

        chunks.push(chunk);
    }

    try {
        return JSON.parse(Buffer.concat(chunks).toString());
    } catch {
        throw fail(400, "Invalid JSON");
    }
}

function parseRecipients(value) {
    if (value == null) return [];

    if (typeof value !== "string") {
        throw fail(400, "Invalid recipients");
    }

    const recipients = [...new Set(
        value.split(/[,;]/)
            .map(item => item.trim())
            .filter(Boolean)
    )];

    if (recipients.some(email =>
        email.length > 254 ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)
    )) {
        throw fail(400, "Invalid email address");
    }

    return recipients;
}

module.exports = async function (req, res, path) {

    if (!/^\/mail(?:\/|$)/.test(path)) {
        return false;
    }

    function json(status, data) {
        res.writeHead(status, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        });

        res.end(JSON.stringify(data));
        return true;
    }

    try {
        const auth = await authenticateSession(req);

        if (!auth.success) {
            return json(auth.statusCode || 401, {
                success: false,
                message: "Authentication required"
            });
        }

        // จำกัดการทดสอบเฉพาะ Super Admin
        if (auth.user.isSuperAdmin !== true) {
            throw fail(403, "Permission denied");
        }

        const ownerId = String(auth.user.id);

        // GET MAIL STATUS
        if (req.method === "GET" && path === "/mail/status") {

            await pool.query(
                "SELECT id FROM mail.messages LIMIT 0"
            );

            return json(200, {
                success: true,
                database: true,
                configured: Boolean(
                    process.env.RESEND_API_KEY &&
                    process.env.MAIL_FROM
                )
            });
        }

        // GET MAIL MESSAGES
        if (req.method === "GET" && path === "/mail/messages") {

            const result = await pool.query(`
                SELECT
                    id,
                    sender AS "from",
                    array_to_string(recipients, ', ') AS "to",
                    array_to_string(cc, ', ') AS cc,
                    array_to_string(bcc, ', ') AS bcc,
                    subject,
                    body,
                    folder,
                    status,
                    is_read AS read,
                    is_starred AS starred,
                    is_important AS important,
                    created_at AS date,
                    provider_message_id AS "providerId"
                FROM mail.messages
                WHERE owner_id = $1
                ORDER BY created_at DESC
                LIMIT 500
            `, [ownerId]);

            return json(200, {
                success: true,
                data: result.rows
            });
        }

        // SEND EMAIL
        if (req.method === "POST" && path === "/mail/send") {

            const origins = (
                process.env.AUTH_ALLOWED_ORIGINS ||
                "http://127.0.0.1:3001,http://localhost:3001"
            ).split(",").map(item => item.trim());

            if (!origins.includes(req.headers.origin)) {
                throw fail(403, "Origin not allowed");
            }

            const input = await readBody(req);

            if (!input || typeof input !== "object") {
                throw fail(400, "Invalid request");
            }

            const to = parseRecipients(input.to);
            const cc = parseRecipients(input.cc);
            const bcc = parseRecipients(input.bcc);

            const subject = typeof input.subject === "string"
                ? input.subject.trim()
                : "";

            const body = typeof input.body === "string"
                ? input.body
                : "";

            if (!to.length) {
                throw fail(400, "Recipient required");
            }

            if (to.length + cc.length + bcc.length > 10) {
                throw fail(400, "Too many recipients");
            }

            if (
                subject.length > 998 ||
                /[\r\n]/.test(subject) ||
                body.length > 50000
            ) {
                throw fail(400, "Invalid message");
            }

            if (input.attachments?.length) {
                throw fail(400, "Attachments not supported yet");
            }

            if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
                throw fail(503, "Mail service not configured");
            }

            const client = await pool.connect();
            let messageId;

            try {
                await client.query("BEGIN");

                await client.query(
                    "SELECT pg_advisory_xact_lock($1::bigint)",
                    [ownerId]
                );

                const recent = await client.query(`
                    SELECT COUNT(*)::int AS total
                    FROM mail.messages
                    WHERE owner_id = $1
                    AND created_at > NOW() - INTERVAL '1 minute'
                `, [ownerId]);

                if (recent.rows[0].total >= 5) {
                    throw fail(429, "Mail rate limit exceeded");
                }

                const created = await client.query(`
                    INSERT INTO mail.messages (
                        owner_id, sender, recipients,
                        cc, bcc, subject, body,
                        folder, status, is_read
                    )
                    VALUES (
                        $1, $2, $3, $4, $5, $6, $7,
                        'outbox', 'sending', TRUE
                    )
                    RETURNING id
                `, [
                    ownerId,
                    process.env.MAIL_FROM,
                    to, cc, bcc, subject, body
                ]);

                messageId = created.rows[0].id;

                await client.query("COMMIT");

            } catch (error) {
                await client.query("ROLLBACK").catch(() => {});
                throw error;
            } finally {
                client.release();
            }

            let sent;

            try {
                sent = await sendMail({
                    to, cc, bcc, subject, body
                });
            } catch {
                // ผลการส่งอาจไม่แน่นอนหากการเชื่อมต่อขาดหาย
                await pool.query(`
                    UPDATE mail.messages
                    SET error_message = 'Provider result unconfirmed',
                        updated_at = NOW()
                    WHERE id = $1 AND owner_id = $2
                `, [messageId, ownerId]);

                throw fail(502, "ตรวจสอบสถานะใน Resend ก่อนส่งซ้ำ");
            }

            try {
                await pool.query(`
                    UPDATE mail.messages
                    SET folder = 'sent',
                        status = 'sent',
                        provider_message_id = $3,
                        sent_at = NOW(),
                        updated_at = NOW()
                    WHERE id = $1 AND owner_id = $2
                `, [messageId, ownerId, sent.id]);
            } catch {
                return json(202, {
                    success: true,
                    warning: "Provider accepted; database update failed",
                    data: {
                        id: messageId,
                        providerId: sent.id
                    }
                });
            }

            return json(200, {
                success: true,
                message: "Email accepted by Resend",
                data: {
                    id: messageId,
                    providerId: sent.id
                }
            });
        }

        return json(404, {
            success: false,
            message: "Mail endpoint not found"
        });

    } catch (error) {

        return json(error.status || 500, {
            success: false,
            message: error.status
                ? error.message
                : "Mail service unavailable"
        });
    }
};