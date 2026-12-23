"use strict";

const crmService = require("../services/crmService");
const { requirePermission, hasPermission } = require("../middleware/permissionMiddleware");

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
    });

    res.end(JSON.stringify(data));
}

async function handleRequest(req, res, callback, additionalPermission) {
    try {
        const auth = await requirePermission(req, "crm.view");

        if (!auth.success) {
            return sendJSON(res, auth.statusCode, {
                success: false,
                message: auth.message
            });
        }

        if (additionalPermission && !hasPermission(auth.user, additionalPermission)) {
            return sendJSON(res, 403, { success: false, message: "Permission denied" });
        }
        const data = await callback();

        return sendJSON(res, 200, {
            success: true,
            data
        });

    } catch (error) {
        console.error("CRM API Error:", error.code || error.name);

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to load CRM data"
        });
    }
}

async function getOverview(req, res) {
    return handleRequest(req, res, () =>
        crmService.getOverview()
    );
}

async function getPipeline(req, res) {
    return handleRequest(req, res, () =>
        crmService.getPipeline()
    );
}

async function getLeadSources(req, res) {
    return handleRequest(req, res, () =>
        crmService.getLeadSources()
    );
}

async function getLeadStatuses(req, res) {
    return handleRequest(req, res, () =>
        crmService.getLeadStatuses()
    );
}

async function getLeads(req, res) {
    return handleRequest(req, res, () => {
        const url = new URL(req.url, "http://localhost");

        return crmService.getLeads({
            page: url.searchParams.get("page"),
            limit: url.searchParams.get("limit"),
            search: url.searchParams.get("search"),
            status: url.searchParams.get("status"),
            source: url.searchParams.get("source")
        });
    }, "leads.view");
}

module.exports = {
    getOverview,
    getPipeline,
    getLeadSources,
    getLeadStatuses,
    getLeads
};