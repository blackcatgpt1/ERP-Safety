"use strict";

const pool = require("../config/postgres");

async function getOverview() {
    const result = await pool.query(`
        SELECT
            (SELECT COUNT(id) FROM crm.accounts) AS accounts,
            (SELECT COUNT(id) FROM crm.contacts) AS contacts,
            (SELECT COUNT(id) FROM crm.leads) AS leads,
            (SELECT COUNT(id) FROM crm.deals) AS deals,
            (SELECT COUNT(id) FROM inventory.products) AS products,
            (SELECT COUNT(id) FROM purchasing.vendors) AS vendors
    `);

    return result.rows[0];
}

async function getPipeline() {
    const result = await pool.query(`
        SELECT
            COALESCE(
                NULLIF(BTRIM(stage), ''),
                'ไม่ระบุ Stage'
            ) AS stage,

            currency_code,
            COUNT(id) AS total_deals,
            COALESCE(SUM(amount), 0) AS total_amount,
            COALESCE(SUM(expected_revenue), 0) AS expected_revenue

        FROM crm.deals

        WHERE closing_date >=
            DATE_TRUNC('month', CURRENT_DATE)::DATE

        AND closing_date <
            (DATE_TRUNC('month', CURRENT_DATE)
            + INTERVAL '1 month')::DATE

        GROUP BY 1, 2
        ORDER BY total_deals DESC
    `);

    return result.rows;
}

async function getLeadSources() {
    const result = await pool.query(`
        SELECT
            COALESCE(
                NULLIF(BTRIM(lead_source), ''),
                'ไม่ระบุแหล่งที่มา'
            ) AS lead_source,

            COUNT(id) AS total_leads

        FROM crm.leads
        GROUP BY 1
        ORDER BY total_leads DESC
    `);

    return result.rows;
}

async function getLeadStatuses() {
    const result = await pool.query(`
        SELECT
            COALESCE(
                NULLIF(BTRIM(lead_status), ''),
                'ไม่ระบุสถานะ'
            ) AS lead_status,

            COUNT(id) AS total_leads

        FROM crm.leads
        GROUP BY 1
        ORDER BY total_leads DESC
    `);

    return result.rows;
}

module.exports = {
    getOverview,
    getPipeline,
    getLeadSources,
    getLeadStatuses
};