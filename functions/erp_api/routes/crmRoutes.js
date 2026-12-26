
"use strict";

const crmController = require("../controllers/crmController");
const crmRecordsController = require("../controllers/crmRecordsController");


async function crmRoutes(req, res, path) {

    const pathname = new URL(path, "http://localhost")
        .pathname
        .replace(/^\/server\/erp_api(?=\/|$)/, "")
        .replace(/\/$/, "");

    console.log("[CRM ROUTE]", req.method, pathname);

    // CREATE RECORD
    if (req.method === "POST") {

        const createMatch = pathname.match(
            /^\/crm\/(leads|contacts|accounts|deals)$/
        );

        if (createMatch) {

            console.log("[CRM CREATE]", createMatch[1]);

            await crmRecordsController.createRecord(
                req,
                res,
                createMatch[1]
            );

            return true;
        }

        return false;
    }

    // UPDATE RECORD (partial update)
    if (req.method === "PATCH") {
        const match = pathname.match(/^\/crm\/(leads|contacts|accounts|deals)\/([^/]+)$/);
        if (!match) return false;
        await crmRecordsController.updateRecord(req, res, match[1], match[2]);
        return true;
    }

    // SOFT DELETE RECORD
    if (req.method === "DELETE") {
        const match = pathname.match(/^\/crm\/(leads|contacts|accounts|deals)\/([^/]+)$/);
        if (!match) return false;
        await crmRecordsController.deleteRecord(req, res, match[1], match[2]);
        return true;
    }

    // READ RECORDS
    if (req.method !== "GET") {
        return false;
    }


    switch (pathname) {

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
            await crmRecordsController.getRecords(
                req, res, "leads"
            );
            return true;

        case "/crm/contacts":
            await crmRecordsController.getRecords(
                req, res, "contacts"
            );
            return true;

        case "/crm/accounts":
            await crmRecordsController.getRecords(
                req, res, "accounts"
            );
            return true;

        case "/crm/deals":
            await crmRecordsController.getRecords(
                req, res, "deals"
            );
            return true;
    }

    // Categorical dropdown options must be matched before the record ID route.
    const optionsMatch = pathname.match(/^\/crm\/(leads|contacts|accounts|deals)\/options$/);
    if (optionsMatch) {
        await crmRecordsController.getFieldOptions(req, res, optionsMatch[1]);
        return true;
    }

    // RECORD DETAILS

    const detailMatch = pathname.match(
        /^\/crm\/(leads|contacts|accounts|deals)\/([^/]+)$/
    );

    if (detailMatch) {

        await crmRecordsController.getRecordById(
            req,
            res,
            detailMatch[1],
            detailMatch[2]
        );

        return true;
    }

    return false;
}

module.exports = crmRoutes;
