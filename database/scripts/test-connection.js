const path = require("path");
const { Client } = require("pg");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === "true",
    connectionTimeoutMillis: 5000
});

async function testConnection() {
    try {
        await client.connect();

        console.log("======================================");
        console.log(" SAFETY ERP - DATABASE CONNECTION");
        console.log("======================================");
        console.log("Status: CONNECTED");

        const result = await client.query(`
            SELECT
                current_database() AS database,
                current_user AS username,
                inet_server_addr() AS server_host,
                inet_server_port() AS server_port,
                current_setting('TimeZone') AS timezone,
                NOW() AS server_time;
        `);

        console.table(result.rows);

        const sources = await client.query(`
            SELECT
                source_code,
                source_name,
                is_active
            FROM integration.data_sources
            ORDER BY id;
        `);

        console.log("\nRegistered Data Sources:");
        console.table(sources.rows);

        console.log("\nDatabase connection test: SUCCESS");

    } catch (error) {
        console.error("\nDatabase connection test: FAILED");
        console.error("Error:", error.message);
        process.exitCode = 1;

    } finally {
        await client.end();
    }
}

testConnection();