"use strict";

const pool = require("../config/postgres");

const MODULES = {
  leads: {
    fields: [
      "full_name",
      "company_name",
      "email",
      "phone",
      "mobile",
      "lead_status",
      "lead_source",
      "industry",
      "job_title",
      "description",
      "first_name",
      "last_name",
      "owner_id",
    ],
    search: ["full_name", "company_name", "email", "phone", "mobile"],
    filters: ["lead_status", "lead_source"],
  },

  contacts: {
    fields: [
      "first_name",
      "last_name",
      "full_name",
      "email",
      "secondary_email",
      "phone",
      "mobile",
      "department",
      "lead_source",
      "line_id",
      "description",
      "account_id",
      "owner_id",
    ],
    search: [
      "full_name",
      "first_name",
      "last_name",
      "email",
      "phone",
      "mobile",
    ],
    filters: ["department", "lead_source"],
  },

  accounts: {
    fields: [
      "account_name",
      "account_type",
      "industry",
      "business_type",
      "customer_type",
      "phone",
      "email",
      "website",
      "tax_id",
      "billing_address",
      "shipping_address",
      "description",
      "owner_id",
    ],
    search: ["account_name", "email", "phone", "tax_id"],
    filters: ["account_type", "industry"],
  },

  deals: {
    fields: [
      "deal_name",
      "amount",
      "expected_revenue",
      "stage",
      "probability",
      "closing_date",
      "currency_code",
      "deal_type",
      "lead_source",
      "next_step",
      "description",
      "account_id",
      "contact_id",
      "owner_id",
    ],
    search: ["deal_name", "stage", "next_step"],
    filters: ["stage", "deal_type"],
  },
};

function getModule(moduleName) {
  if (!Object.hasOwn(MODULES, moduleName)) {
    throw new Error("Invalid CRM module");
  }

  return MODULES[moduleName];
}

// Explicit allowlist of categorical form fields; never query an arbitrary column.
const OPTION_FIELDS = {
  leads: ["industry", "lead_status", "lead_source"],
  contacts: ["department", "lead_source"],
  accounts: ["account_type", "industry", "business_type", "customer_type"],
  deals: ["stage", "deal_type", "lead_source"],
};

const SHARED_OPTION_MODULES = {
  lead_source: ["leads", "contacts", "deals"],
  industry: ["leads", "accounts"],
};

async function getFieldOptions(moduleName, readableModules) {
  getModule(moduleName);
  const readable = new Set(readableModules);
  if (!readable.has(moduleName)) throw new Error("Module is not readable");
  const options = await Promise.all(OPTION_FIELDS[moduleName].map(async field => {
    const modules = (SHARED_OPTION_MODULES[field] || [moduleName])
      .filter(name => readable.has(name) && OPTION_FIELDS[name]?.includes(field));
    const sql = modules.map(name =>
      `SELECT DISTINCT BTRIM(${field}::text) AS value FROM crm.${name} WHERE deleted_at IS NULL AND ${field} IS NOT NULL`
    ).join(" UNION ");
    const missingLabels = ["", "-", "ไม่ระบุแหล่งที่มา", "ไม่ระบุสถานะ"];
    const result = await pool.query(`SELECT value FROM (${sql}) AS available WHERE NOT (value = ANY($1::text[])) ORDER BY value`, [missingLabels]);
    return [field, result.rows.map(row => row.value)];
  }));
  return Object.fromEntries(options);
}

async function getRecords(moduleName, options = {}) {
  const config = getModule(moduleName);

  const page = Math.max(1, parseInt(options.page, 10) || 1);

  const limit = Math.min(100, Math.max(1, parseInt(options.limit, 10) || 25));

  const offset = (page - 1) * limit;

  const params = [];
  const conditions = ["r.deleted_at IS NULL"];

  const search = String(options.search || "").trim();

  if (search) {
    params.push(`%${search}%`);

    const searchConditions = config.search.map(
      (field) => `r.${field} ILIKE $${params.length}`,
    );

    conditions.push(`(${searchConditions.join(" OR ")})`);
  }

  for (const field of config.filters) {
    if (options[field]) {
      params.push(String(options[field]));

      conditions.push(`r.${field} = $${params.length}`);
    }
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await pool.query(
    `
        SELECT COUNT(*) AS total
        FROM crm.${moduleName} r
        ${where}
        `,
    params,
  );

  const total = Number(countResult.rows[0].total);

  const fields = config.fields.map((field) => `r.${field}`).join(", ");

  const result = await pool.query(
    `
        SELECT
            r.id,
            ${fields},
            r.created_at,
            r.updated_at,
            CONCAT_WS(
                ' ',
                s.first_name,
                s.last_name
            ) AS owner_name

        FROM crm.${moduleName} r

        LEFT JOIN core.staff_directory s
            ON s.id = r.owner_id

        ${where}

        ORDER BY r.id DESC

        LIMIT $${params.length + 1}
        OFFSET $${params.length + 2}
        `,
    [...params, limit, offset],
  );

  return {
    records: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getRecordById(moduleName, id) {
  const config = getModule(moduleName);

  const fields = config.fields.map((field) => `r.${field}`).join(", ");

  const result = await pool.query(
    `
        SELECT
            r.id,
            ${fields},
            r.created_at,
            r.updated_at,
            CONCAT_WS(
                ' ',
                s.first_name,
                s.last_name
            ) AS owner_name

        FROM crm.${moduleName} r

        LEFT JOIN core.staff_directory s
            ON s.id = r.owner_id

        WHERE r.id = $1 AND r.deleted_at IS NULL
        `,
    [id],
  );

  return result.rows[0] || null;
}



async function createRecord(moduleName, body) {
    const config = getModule(moduleName);

    function invalid(message) {
        return Object.assign(new Error(message), {
            statusCode: 400
        });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw invalid("Invalid record data");
    }

    const data = {};

    const blockedFields = [
        "owner_id",
        "account_id",
        "contact_id",
        "expected_revenue"
    ];

    for (const field of config.fields) {
        if (blockedFields.includes(field)) continue;

        if (!Object.hasOwn(body, field)) continue;

        const value = body[field];

        if (value === null || value === "") continue;

        if (typeof value !== "string" &&
            typeof value !== "number") {
            throw invalid(`Invalid field: ${field}`);
        }

        data[field] = String(value).trim();
    }

    if (moduleName === "leads" ||
        moduleName === "contacts") {

        const fullName = [
            data.first_name,
            data.last_name
        ].filter(Boolean).join(" ");

        data.full_name = fullName || data.full_name || "";

        if (!data.full_name.trim()) {
            throw invalid("Name is required");
        }
    }

    if (moduleName === "accounts" &&
        !data.account_name) {
        throw invalid("Account name is required");
    }

    if (moduleName === "deals") {

        if (!data.deal_name) {
            throw invalid("Deal name is required");
        }

        for (const field of ["amount", "probability"]) {
            if (data[field] === undefined) continue;

            const value = Number(data[field]);

            if (!Number.isFinite(value) || value < 0) {
                throw invalid(`Invalid ${field}`);
            }

            if (field === "probability" && value > 100) {
                throw invalid("Probability must be 0-100");
            }

            data[field] = value;
        }

        data.currency_code = data.currency_code || "THB";

        if (
            data.amount !== undefined &&
            data.probability !== undefined
        ) {
            data.expected_revenue =
                data.amount * data.probability / 100;
        }
    }

    if (data.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        throw invalid("Invalid email address");
    }

    const fields = Object.keys(data);
    const values = Object.values(data);

    if (!fields.length) {
        throw invalid("No record data");
    }

    const placeholders = fields.map(
        (_, index) => `$${index + 1}`
    );

    const result = await pool.query(
        `
        INSERT INTO crm.${moduleName}
        (${fields.join(", ")})
        VALUES (${placeholders.join(", ")})
        RETURNING *
        `,
        values
    );

    return result.rows[0];
}



async function updateRecord(moduleName, id, body) {
    const config = getModule(moduleName);
    const invalid = message => Object.assign(new Error(message), { statusCode: 400 });
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw invalid("Invalid record data");
    }

    // Do not accept system, ownership, relation or derived fields in this form.
    const blocked = new Set(["owner_id", "account_id", "contact_id", "full_name", "expected_revenue", "currency_code"]);
    const data = {};
    for (const [field, raw] of Object.entries(body)) {
        if (!config.fields.includes(field) || blocked.has(field)) {
            throw invalid(`Field cannot be edited: ${field}`);
        }
        if (raw !== null && typeof raw !== "string" && typeof raw !== "number") {
            throw invalid(`Invalid field: ${field}`);
        }
        const value = raw === null ? null : String(raw).trim() || null;
        if (["email", "secondary_email"].includes(field) && value &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            throw invalid(`Invalid email address: ${field}`);
        }
        if (["amount", "probability"].includes(field) && value !== null) {
            const number = Number(value);
            if (!Number.isFinite(number) || number < 0 || (field === "probability" && number > 100)) {
                throw invalid(`Invalid ${field}`);
            }
            data[field] = number;
        } else {
            data[field] = value;
        }
    }
    if (!Object.keys(data).length) throw invalid("No changes to save");

    const changed = field => Object.hasOwn(data, field);
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const existing = await client.query(`SELECT * FROM crm.${moduleName} WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, [id]);
        if (!existing.rows.length) {
            await client.query("ROLLBACK");
            return null;
        }
        const current = existing.rows[0];
        const next = { ...current, ...data };

        if (["leads", "contacts"].includes(moduleName) && (changed("first_name") || changed("last_name"))) {
            data.full_name = [next.first_name, next.last_name].filter(Boolean).join(" ").trim();
            if (!data.full_name) throw invalid("Name is required");
        }
        if (moduleName === "accounts" && changed("account_name") && !next.account_name) {
            throw invalid("Account name is required");
        }
        if (moduleName === "deals") {
            if (changed("deal_name") && !next.deal_name) throw invalid("Deal name is required");
            if (changed("amount") || changed("probability")) {
                data.expected_revenue = next.amount == null || next.probability == null
                    ? null : Number(next.amount) * Number(next.probability) / 100;
            }
        }
        const fields = Object.keys(data);
        const values = Object.values(data);
        const assignments = fields.map((field, index) => `${field} = $${index + 1}`);
        const result = await client.query(
            `UPDATE crm.${moduleName} SET ${assignments.join(", ")}, updated_at = NOW() WHERE id = $${values.length + 1} RETURNING id`,
            [...values, id]
        );
        await client.query("COMMIT");
        return result.rows[0] || null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

async function deleteRecord(moduleName, id, actorId) {
    getModule(moduleName); // Validate the SQL identifier against the module allowlist.
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const current = await client.query(
            `SELECT id FROM crm.${moduleName} WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, [id]
        );
        if (!current.rows.length) {
            await client.query("ROLLBACK");
            return null;
        }
        // Prevent hiding a parent while active CRM records still reference it.
        // No related row is changed or deleted.
        const references = moduleName === "accounts"
            ? [["contacts", "account_id"], ["deals", "account_id"]]
            : moduleName === "contacts" ? [["deals", "contact_id"]] : [];
        for (const [table, field] of references) {
            const linked = await client.query(
                `SELECT 1 FROM crm.${table} WHERE ${field} = $1 AND deleted_at IS NULL LIMIT 1`, [id]
            );
            if (linked.rows.length) {
                throw Object.assign(new Error(`Cannot delete: active ${table} are linked to this record.`), { statusCode: 409 });
            }
        }
        const result = await client.query(
            `UPDATE crm.${moduleName} SET deleted_at = NOW(), deleted_by = $2, updated_at = NOW()
             WHERE id = $1 AND deleted_at IS NULL RETURNING id, deleted_at`, [id, actorId]
        );
        await client.query("COMMIT");
        return result.rows[0] || null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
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
