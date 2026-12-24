"use strict";

const pool = require("../config/postgres");
const { authenticateSession } = require("../middleware/sessionMiddleware");
const attachments = require("../services/directAttachmentService");
const { hasPermission } = require("../middleware/permissionMiddleware");

function send(res, code, data) {
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(JSON.stringify(data));
}
function validId(value) {
    return typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}
function validOrigin(req) {
    const origins = (process.env.AUTH_ALLOWED_ORIGINS || "http://127.0.0.1:3001,http://localhost:3001").split(",").map(v => v.trim());
    return origins.includes(req.headers.origin);
}
async function readBody(req, maxBytes = 32768) {
    if (String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase() !== "application/json") throw Object.assign(new Error("JSON required"), { status: 415 });
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        const buf = Buffer.from(chunk);
        size += buf.length;
        if (size > maxBytes) throw Object.assign(new Error("Request too large"), { status: 413 });
        chunks.push(buf);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
        throw Object.assign(new Error("Invalid JSON"), { status: 400 });
    }
}
const MESSAGE_FIELDS = 'id::text AS id, sender_id::text AS "senderId", recipient_id::text AS "recipientId", body AS text, created_at AS "createdAt"';

function createDirectMessageRoutes(db = pool, authSession = authenticateSession) {
    return async function directMessageRoutes(req, res, path) {
        if (!path.startsWith("/communication/")) return false;
        const match = /^\/communication\/direct\/([0-9]+)$/.exec(path);
        const media = /^\/communication\/direct\/([0-9]+)\/media$/.exec(path);
        const mediaRequest = media && req.method === "GET";
        const upload = /^\/communication\/direct\/([0-9]+)\/file$/.exec(path);
        const file = /^\/communication\/files\/([0-9]+)$/.exec(path);
        const uploadRequest = upload && req.method === "POST";
        const fileRequest = file && req.method === "GET";
        const read = /^\/communication\/direct\/([0-9]+)\/read$/.exec(path);
        const readRequest = read && req.method === "POST";
        const directory = path === "/communication/users" && req.method === "GET";
        const inbox = path === "/communication/inbox" && req.method === "GET";
        if (!mediaRequest && !directory && !inbox && !uploadRequest && !fileRequest && !readRequest && !(match && ["GET", "POST"].includes(req.method))) {
            send(res, 404, { success: false, message: "Communication endpoint not found" });
            return true;
        }
        try {
            const auth = await authSession(req);
            if (!auth.success) {
                send(res, auth.statusCode || 401, { success: false, message: auth.message || "Authentication required" });
                return true;
            }
            if (!hasPermission(auth.user, "communication.view") ||
                (req.method === "POST" && !readRequest && !hasPermission(auth.user, "communication.create"))) {
                send(res, 403, { success: false, message: "Permission denied" });
                return true;
            }
            const me = String(auth.user.id);
            if (inbox) {
                const result = await db.query(`
                    SELECT * FROM (
                        SELECT m.id::text AS id, m.sender_id::text AS "senderId",
                          COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''), u.username) AS "senderName",
                          CASE WHEN m.body ~ '^\\[giphy:[A-Za-z0-9_-]{1,80}\\]' THEN 'GIF / Sticker' ELSE LEFT(m.body, 180) END AS preview, m.created_at AS "createdAt"
                        FROM communication.direct_messages m
                        JOIN auth.users u ON u.id = m.sender_id
                        WHERE m.recipient_id = $1 AND u.is_active = TRUE AND u.is_verified = TRUE
                        ORDER BY m.id DESC LIMIT 100
                    ) incoming ORDER BY id::bigint ASC
                `, [me]);
                const unread = await db.query(`
                    SELECT sender_id::text AS "senderId", COUNT(*)::int AS count, MAX(id)::text AS "latestId"
                    FROM communication.direct_messages
                    WHERE recipient_id=$1 AND read_at IS NULL
                    GROUP BY sender_id
                `, [me]);
                send(res, 200, { success: true, data: result.rows, unread: unread.rows });
                return true;
            }
            if (directory) {
                const result = await db.query(`
                    SELECT id::text AS id, username,
                      COALESCE(NULLIF(TRIM(CONCAT_WS(' ', first_name, last_name)), ''), username) AS name
                    FROM auth.users
                    WHERE id <> $1 AND is_active = TRUE AND is_verified = TRUE
                    ORDER BY name, id LIMIT 500
                `, [me]);
                send(res, 200, { success: true, data: result.rows });
                return true;
            }
            if (fileRequest) {
                if (!validId(file[1])) {
                    send(res, 400, {success:false,message:"Invalid file identifier"});
                    return true;
                }
                const result = await attachments.loadAttachment(db, me, file[1]);
                if (!result) {
                    send(res,404,{success:false,message:"File unavailable"});
                    return true;
                }
                attachments.sendAttachment(req,res,result);
                return true;
            }
            const peer = (mediaRequest ? media : readRequest ? read : uploadRequest ? upload : match)[1];
            if (!validId(peer) || me === peer) {
                send(res, 400, { success: false, message: "Invalid recipient" });
                return true;
            }
            if (req.method === "POST" && !validOrigin(req)) {
                send(res, 403, { success: false, message: "Origin not allowed" });
                return true;
            }
            const user = await db.query("SELECT 1 FROM auth.users WHERE id = $1 AND is_active = TRUE AND is_verified = TRUE", [peer]);
            if (!user.rowCount) {
                send(res, 404, { success: false, message: "Recipient unavailable" });
                return true;
            }
            if (mediaRequest) {
                const params = new URL(req.url, "http://localhost").searchParams;
                const before = params.get("before");
                if (before !== null && !validId(before)) {
                    send(res,400,{success:false,message:"Invalid cursor"});
                    return true;
                }
                const result = await db.query(`
                    SELECT ${attachments.joinedMessageFields}
                    FROM communication.direct_messages m
                    LEFT JOIN communication.direct_attachments a ON a.message_id=m.id
                    WHERE ((m.sender_id=$1 AND m.recipient_id=$2) OR
                           (m.sender_id=$2 AND m.recipient_id=$1))
                      AND ($3::bigint IS NULL OR m.id < $3::bigint)
                      AND (a.message_id IS NOT NULL OR m.body ~* 'https?://')
                    ORDER BY m.id DESC LIMIT 51
                `,[me,peer,before]);
                const rows=result.rows.slice(0,50);
                send(res,200,{success:true,data:{rows,nextCursor:result.rows.length>50?rows.at(-1).id:null}});
                return true;
            }
            if (readRequest) {
                const body=await readBody(req);
                const through=body?.throughId;
                if(!validId(through)) {
                    send(res,400,{success:false,message:"Invalid message identifier"});
                    return true;
                }
                const result=await db.query(`
                    UPDATE communication.direct_messages SET read_at=NOW()
                    WHERE recipient_id=$1 AND sender_id=$2 AND id<=$3 AND read_at IS NULL
                `,[me,peer,through]);
                send(res,200,{success:true,data:{updated:result.rowCount}});
                return true;
            }
            if (uploadRequest) {
                const body = await readBody(req, attachments.MAX_FILE_REQUEST);
                const result = await attachments.saveAttachment(db, me, peer, body);
                send(res,result.code,result.item ? {success:true,data:result.item} : {success:false,message:"File not saved; please try again"});
                return true;
            }
            if (req.method === "GET") {
                const result = await db.query(`
                    SELECT * FROM (
                        SELECT ${attachments.joinedMessageFields}, m.read_at AS "readAt"
                        FROM communication.direct_messages m
                        LEFT JOIN communication.direct_attachments a ON a.message_id=m.id
                        WHERE (m.sender_id = $1 AND m.recipient_id = $2)
                           OR (m.sender_id = $2 AND m.recipient_id = $1)
                        ORDER BY m.id DESC LIMIT 100
                    ) t ORDER BY id::bigint ASC
                `, [me, peer]);
                send(res, 200, { success: true, data: result.rows });
                return true;
            }
            const body = await readBody(req);
            const message = typeof body?.text === "string" ? body.text.trim() : "";
            const clientId = body?.clientId;
            if (!message || [...message].length > 4000 || typeof clientId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(clientId)) {
                send(res, 400, { success: false, message: "Invalid message" });
                return true;
            }
            const result = await db.query(`
                INSERT INTO communication.direct_messages (sender_id, recipient_id, body, client_id)
                SELECT $1, id, $3, $4 FROM auth.users
                WHERE id = $2 AND is_active = TRUE AND is_verified = TRUE
                ON CONFLICT (sender_id, client_id) DO NOTHING
                RETURNING ${MESSAGE_FIELDS}
            `, [me, peer, message, clientId]);
            if (result.rowCount) {
                send(res, 201, { success: true, data: result.rows[0] });
            } else {
                const existing = await db.query(`
                    SELECT ${MESSAGE_FIELDS} FROM communication.direct_messages
                    WHERE sender_id = $1 AND recipient_id = $2 AND client_id = $3 AND body = $4
                `, [me, peer, clientId, message]);
                if (existing.rowCount) send(res, 200, { success: true, data: existing.rows[0] });
                else send(res, 409, { success: false, message: "Message not saved; retry with a new message" });
            }
            return true;
        } catch (error) {
            console.error("Communication API:", error.code || error.name);
            const code = [400, 413, 415].includes(error.status) ? error.status : error.code === "42P01" || error.code === "3F000" ? 503 : 500;
            send(res, code, {success: false, message: code === 503 ? "Communication database migration required" : code === 500 ? "Unable to process communication request" : error.message});
            return true;
        }
    };
}
module.exports = createDirectMessageRoutes();
module.exports.createDirectMessageRoutes = createDirectMessageRoutes;
