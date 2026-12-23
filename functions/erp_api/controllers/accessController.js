"use strict";

const service = require("../services/accessService");
const { requireSuperAdmin } = require("../middleware/permissionMiddleware");

function send(res, status, payload) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(JSON.stringify(payload));
}

async function readBody(req) {
    if (String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase() !== "application/json") throw Object.assign(new Error("JSON required"), { statusCode: 415 });
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        const buffer = Buffer.from(chunk);
        size += buffer.length;
        if (size > 65536) throw Object.assign(new Error("Request too large"), { statusCode: 413 });
        chunks.push(buffer);
    }
    try {
        const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
        return data;
    } catch {
        throw Object.assign(new Error("Invalid request body"), { statusCode: 400 });
    }
}

async function accessRoutes(req, res, path) {
    const match = path.match(/^\/admin\/access\/roles\/(\d+)$/);
    if (!match && path !== "/admin/access/roles" && path !== "/admin/permissions") return false;
    try {
        const auth = await requireSuperAdmin(req);
        if (!auth.success) {
            send(res, auth.statusCode || 401, { success: false, message: auth.message });
            return true;
        }
        if (["POST", "PUT", "DELETE"].includes(req.method)) {
            const allowed = (process.env.AUTH_ALLOWED_ORIGINS || "http://127.0.0.1:3001,http://localhost:3001").split(",").map(v => v.trim());
            if (!allowed.includes(req.headers.origin)) {
                send(res, 403, { success: false, message: "Origin not allowed" });
                return true;
            }
        }
        let data;
        let status = 200;
        if (req.method === "GET" && path === "/admin/permissions") data = await service.listPermissions();
        else if (req.method === "GET" && path === "/admin/access/roles") data = await service.listRoles();
        else if (req.method === "POST" && path === "/admin/access/roles") {
            data = await service.createRole(await readBody(req));
            status = 201;
        } else if (match && req.method === "PUT") data = await service.updateRole(match[1], await readBody(req));
        else if (match && req.method === "DELETE") data = await service.deleteRole(match[1], (await readBody(req)).version);
        else {
            send(res, 405, { success: false, message: "Method not allowed" });
            return true;
        }
        send(res, status, { success: true, data });
    } catch (error) {
        if (!error.statusCode) console.error("[ACCESS ADMIN]", error.code || error.name);
        send(res, error.statusCode || 500, { success: false, message: error.statusCode ? error.message : "Access management operation failed" });
    }
    return true;
}

module.exports = accessRoutes;
