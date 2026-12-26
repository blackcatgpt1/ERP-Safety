"use strict";
const fs = require("node:fs");
const path = require("node:path");
const pool = require("../config/postgres");

(async () => {
    let client;
    try {
        const target = process.argv.find(arg => arg.startsWith("--target="))?.split("=")[1];
        const configured = process.env.NEON_DATABASE_URL ? "neon" : "local";
        if (target !== configured || !process.argv.includes("--apply")) {
            throw new Error(`Migration not run. Configured target: ${configured}. Use --target=${configured} --apply only for the intended database.`);
        }
        if (configured === "local" && !["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST)) {
            throw new Error("Local target requires DB_HOST to be localhost, 127.0.0.1 or ::1.");
        }
        const sql = fs.readFileSync(path.resolve(__dirname, "../../../database/migrations/012_crm_soft_delete.sql"), "utf8");
        client = await pool.connect();
        const db = await client.query("SELECT current_database() AS name");
        console.log(`Applying CRM soft delete migration to ${configured}: ${db.rows[0].name}`);
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("COMMIT");
        console.log("CRM soft delete migration applied successfully.");
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("CRM migration failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (client) client.release();
        await pool.end();
    }
})();
