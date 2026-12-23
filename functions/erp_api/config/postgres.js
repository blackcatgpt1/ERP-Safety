"use strict";

const path = require("path");
const { Pool } = require("pg");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env"),
    quiet: true
});

// =====================================
// DATABASE CONFIGURATION
// =====================================

const neonUrl = process.env.NEON_DATABASE_URL;

const config = neonUrl
    ? {
        connectionString: neonUrl,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 30000,
        statement_timeout: 15000,
        application_name: "Safety ERP Backend"
    }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,

        ssl: process.env.DB_SSL === "true",

        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
        statement_timeout: 15000,


        application_name: "Safety ERP Backend"
    };

const pool = new Pool(config);

pool.on("error", (error) => {
    console.error(
        "PostgreSQL pool error:",
        error.code
    );
});

module.exports = pool;