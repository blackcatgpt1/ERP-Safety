"use strict";

const pool = require("../config/postgres");

async function getOverview() {
    const result = await pool.query(`
        SELECT
            (SELECT COUNT(id) FROM crm.accounts WHERE deleted_at IS NULL) AS accounts,
            (SELECT COUNT(id) FROM crm.contacts WHERE deleted_at IS NULL) AS contacts,
            (SELECT COUNT(id) FROM crm.leads WHERE deleted_at IS NULL) AS leads,
            (SELECT COUNT(id) FROM crm.deals WHERE deleted_at IS NULL) AS deals,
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

        WHERE deleted_at IS NULL
        AND closing_date >=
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
        WHERE deleted_at IS NULL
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
        WHERE deleted_at IS NULL
        GROUP BY 1
        ORDER BY total_leads DESC
    `);

    return result.rows;
}

async function getLeads(options = {}) {
    const page = Math.max(1, Number.parseInt(options.page, 10) || 1);
    const limit = Math.min(
        100,
        Math.max(1, Number.parseInt(options.limit, 10) || 25)
    );

    const offset = (page - 1) * limit;

    const conditions = ["l.deleted_at IS NULL"];
    const params = [];

    const search = String(options.search || "").trim();
    const status = String(options.status || "").trim();
    const source = String(options.source || "").trim();

    if (search) {
        params.push(`%${search}%`);

        conditions.push(`
            (
                l.full_name ILIKE $${params.length}
                OR l.first_name ILIKE $${params.length}
                OR l.last_name ILIKE $${params.length}
                OR l.company_name ILIKE $${params.length}
                OR l.email ILIKE $${params.length}
                OR l.phone ILIKE $${params.length}
                OR l.mobile ILIKE $${params.length}
            )
        `);
    }

    if (status) {
        params.push(status);
        conditions.push(`l.lead_status = $${params.length}`);
    }

    if (source) {
        params.push(source);
        conditions.push(`l.lead_source = $${params.length}`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const countResult = await pool.query(`
        SELECT COUNT(l.id) AS total
        FROM crm.leads l
        ${where}
    `, params);

    const total = Number(countResult.rows[0].total);

    const result = await pool.query(`
        SELECT
            l.id,
            l.company_name,
            l.first_name,
            l.last_name,
            l.full_name,
            l.job_title,
            l.email,
            l.phone,
            l.mobile,
            l.lead_source,
            l.lead_status,
            l.industry,
            l.is_converted,

            CONCAT_WS(
                ' ',
                s.first_name,
                s.last_name
            ) AS owner_name

        FROM crm.leads l

        LEFT JOIN core.staff_directory s
            ON s.id = l.owner_id

        ${where}

        ORDER BY l.id DESC

        LIMIT $${params.length + 1}
        OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    return {
        records: result.rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

module.exports = {
    getOverview,
    getPipeline,
    getLeadSources,
    getLeadStatuses,
    getLeads
};

