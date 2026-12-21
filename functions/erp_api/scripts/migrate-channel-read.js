"use strict";

const fs = require("node:fs");
const path = require("node:path");
const pool = require("../config/postgres");

(async () => {
    try {
        const sql = fs.readFileSync(
            path.resolve(
                __dirname,
                "../../../database/migrations/006_channel_read.sql"
            ),
            "utf8"
        ).replace(/^\uFEFF/, "");

        await pool.query(sql);

        console.log(
            "Channel read migration applied successfully."
        );

    } catch (error) {
        console.error(
            "Migration failed:",
            error.code || error.name,
            error.message
        );

        process.exitCode = 1;

    } finally {
        await pool.end();
    }
})();