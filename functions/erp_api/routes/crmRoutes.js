"use strict";

const crmController = require("../controllers/crmController");

async function crmRoutes(req, res, path) {

    if (req.method !== "GET") {
        return false;
    }

    switch (path) {

        case "/crm/overview":
            await crmController.getOverview(req, res);
            return true;

        case "/crm/pipeline":
            await crmController.getPipeline(req, res);
            return true;

        case "/crm/lead-sources":
            await crmController.getLeadSources(req, res);
            return true;

        case "/crm/lead-statuses":
            await crmController.getLeadStatuses(req, res);
            return true;

        case "/crm/leads":
            await crmController.getLeads(req, res);
            return true;

        default:
            return false;
    }
}

module.exports = crmRoutes;