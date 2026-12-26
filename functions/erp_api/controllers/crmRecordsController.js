
"use strict";

const crmRecords = require("../services/crmRecords");

const {
    requirePermission,
    hasPermission
} = require("../middleware/permissionMiddleware");

const ALLOWED_MODULES = new Set([
    "leads",
    "contacts",
    "accounts",
    "deals"
]);

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
    });

    res.end(JSON.stringify(data));
}

async function handleRequest(req, res, moduleName, callback) {
    try {
        if (!ALLOWED_MODULES.has(moduleName)) {
            return sendJSON(res, 400, {
                success: false,
                message: "Invalid CRM module"
            });
        }

        const auth = await requirePermission(req, "crm.view");

        if (!auth.success) {
            return sendJSON(res, auth.statusCode, {
                success: false,
                message: auth.message
            });
        }

        if (!hasPermission(auth.user, `${moduleName}.view`)) {
            return sendJSON(res, 403, {
                success: false,
                message: "Permission denied"
            });
        }

        const data = await callback(auth.user);

        if (data === null) {
            return sendJSON(res, 404, {
                success: false,
                message: "Record not found"
            });
        }

        return sendJSON(res, 200, {
            success: true,
            data
        });

    } catch (error) {
        console.error(
            "CRM Records API Error:",
            error.code || error.name
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to load CRM records"
        });
    }
}

async function getRecords(req, res, moduleName) {
    return handleRequest(req, res, moduleName, async () => {
        const url = new URL(req.url, "http://localhost");

        const options = Object.fromEntries(
            url.searchParams.entries()
        );

        return crmRecords.getRecords(moduleName, options);
    });
}

async function getFieldOptions(req, res, moduleName) {
    return handleRequest(req, res, moduleName, async user => {
        const readableModules = [...ALLOWED_MODULES].filter(name => hasPermission(user, `${name}.view`));
        return crmRecords.getFieldOptions(moduleName, readableModules);
    });
}

async function getRecordById(req, res, moduleName, id) {
    if (
        !/^[1-9]\d{0,18}$/.test(String(id)) ||
        BigInt(id) > 9223372036854775807n
    ) {
        return sendJSON(res, 400, {
            success: false,
            message: "Invalid record ID"
        });
    }

    return handleRequest(req, res, moduleName, async () => {
        return crmRecords.getRecordById(moduleName, id);
    });
}


async function readCreateBody(req) {
    const chunks = [];
    let size = 0;

    for await (const chunk of req) {
        const buffer = Buffer.from(chunk);

        size += buffer.length;

        if (size > 1024 * 1024) {
            throw Object.assign(
                new Error("Request body too large"),
                { statusCode: 413 }
            );
        }

        chunks.push(buffer);
    }

    try {
        return JSON.parse(
            Buffer.concat(chunks).toString("utf8")
        );
    } catch {
        throw Object.assign(
            new Error("Invalid JSON data"),
            { statusCode: 400 }
        );
    }
}

async function createRecord(req, res, moduleName) {
    try {
        if (!ALLOWED_MODULES.has(moduleName)) {
            return sendJSON(res, 400, {
                success: false,
                message: "Invalid CRM module"
            });
        }

        const auth = await requirePermission(
            req,
            "crm.view"
        );

        if (!auth.success) {
            return sendJSON(res, auth.statusCode, {
                success: false,
                message: auth.message
            });
        }

        const allowed = await hasPermission(
            auth.user,
            `${moduleName}.create`
        );

        if (!allowed) {
            return sendJSON(res, 403, {
                success: false,
                message: "Permission denied"
            });
        }

        const body = await readCreateBody(req);

        const record = await crmRecords.createRecord(
            moduleName,
            body
        );

        return sendJSON(res, 201, {
            success: true,
            message: "Record created successfully",
            data: record
        });

    } catch (error) {
        console.error(
            "[CRM CREATE]",
            moduleName,
            error.code || error.name
        );

        const statusCode = error.statusCode;

        if ([400, 413].includes(statusCode)) {
            return sendJSON(res, statusCode, {
                success: false,
                message: error.message
            });
        }

        if (error.code === "23505") {
            return sendJSON(res, 409, {
                success: false,
                message: "Record already exists"
            });
        }

        if (["23502", "23503", "23514", "22P02", "22007"]
            .includes(error.code)) {
            return sendJSON(res, 400, {
                success: false,
                message: "Invalid or incomplete record data"
            });
        }

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to create record"
        });
    }
}


async function updateRecord(req, res, moduleName, id) {
    try {
        if (!ALLOWED_MODULES.has(moduleName) ||
            !/^[1-9]\d{0,18}$/.test(String(id)) ||
            BigInt(id) > 9223372036854775807n) {
            return sendJSON(res, 400, { success: false, message: "Invalid CRM module or record ID" });
        }

        const auth = await requirePermission(req, "crm.view");
        if (!auth.success) {
            return sendJSON(res, auth.statusCode, { success: false, message: auth.message });
        }
        if (!hasPermission(auth.user, `${moduleName}.view`) ||
            !hasPermission(auth.user, `${moduleName}.edit`)) {
            return sendJSON(res, 403, { success: false, message: "Permission denied" });
        }

        const body = await readCreateBody(req);
        const record = await crmRecords.updateRecord(moduleName, id, body);
        if (!record) {
            return sendJSON(res, 404, { success: false, message: "Record not found" });
        }
        return sendJSON(res, 200, { success: true, message: "Record updated successfully", data: record });
    } catch (error) {
        console.error("[CRM UPDATE]", moduleName, error.code || error.name);
        if ([400, 413].includes(error.statusCode)) {
            return sendJSON(res, error.statusCode, { success: false, message: error.message });
        }
        if (error.code === "23505") {
            return sendJSON(res, 409, { success: false, message: "Record already exists" });
        }
        if (["23502", "23503", "23514", "22P02", "22007", "22008", "22001", "22003"].includes(error.code)) {
            return sendJSON(res, 400, { success: false, message: "Invalid or incomplete record data" });
        }
        return sendJSON(res, 500, { success: false, message: "Unable to update record" });
    }
}

async function deleteRecord(req, res, moduleName, id) {
    try {
        if (!ALLOWED_MODULES.has(moduleName) || !/^[1-9]\d{0,18}$/.test(String(id)) ||
            BigInt(id) > 9223372036854775807n) {
            return sendJSON(res, 400, { success: false, message: "Invalid CRM module or record ID" });
        }
        const auth = await requirePermission(req, "crm.view");
        if (!auth.success) {
            return sendJSON(res, auth.statusCode, { success: false, message: auth.message });
        }
        if (!hasPermission(auth.user, `${moduleName}.view`) ||
            !hasPermission(auth.user, `${moduleName}.delete`)) {
            return sendJSON(res, 403, { success: false, message: "Permission denied" });
        }
        if (auth.user.id == null) {
            return sendJSON(res, 403, { success: false, message: "User identity unavailable" });
        }
        const record = await crmRecords.deleteRecord(moduleName, id, String(auth.user.id));
        if (!record) return sendJSON(res, 404, { success: false, message: "Record not found or already deleted" });
        return sendJSON(res, 200, { success: true, message: "Record deleted successfully", data: record });
    } catch (error) {
        console.error("[CRM DELETE]", moduleName, error.code || error.name);
        if (error.statusCode === 409) {
            return sendJSON(res, 409, { success: false, message: error.message });
        }
        return sendJSON(res, 500, { success: false, message: "Unable to delete record" });
    }
}

module.exports = {
    getRecords,
    getRecordById,
    createRecord,
    updateRecord,
    deleteRecord,
    getFieldOptions
};
