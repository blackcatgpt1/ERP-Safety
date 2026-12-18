"use strict";

const express = require("express");

// =========================================
// DATABASE MODE
// =========================================

if (process.env.ERP_DB_MODE === "local") {
  process.env.NEON_DATABASE_URL = "";
}

// =========================================
// IMPORT MODULES
// =========================================

const pool = require("./config/postgres");
const apiHandler = require("./index");

// =========================================
// SERVER CONFIGURATION
// =========================================

const app = express();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";

app.disable("x-powered-by");

// =========================================
// HEALTH CHECK
// =========================================

app.get("/server/erp_api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.json({
      success: true,
      application: "Safety ERP",
      server: "Node.js + Express",
      database: "Connected",
      status: "healthy",
      runtime: process.version,
    });
  } catch (error) {
    console.error("Database Error:", error.code);

    return res.status(503).json({
      success: false,
      database: "Disconnected",
      status: "unhealthy",
    });
  }
});

// =========================================
// ERP API ROUTES
// =========================================

app.use("/server/erp_api", async (req, res) => {
  try {
    await apiHandler(req, res);
  } catch (error) {
    console.error(
      "API Error:",
      error.code || error.name
    );

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }

    if (!res.writableEnded) {
      res.end();
    }
  }
});

// =========================================
// 404 RESPONSE
// =========================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// =========================================
// START SERVER
// =========================================

async function startServer() {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database_name,
        to_regclass('auth.users')::text AS users_table
    `);

    if (!result.rows[0].users_table) {
      throw new Error("Required auth.users table not found");
    }

    const server = app.listen(PORT, HOST, () => {
      console.log("======================================");
      console.log("SAFETY ERP BACKEND");
      console.log("======================================");
      console.log("Server: Node.js + Express");
      console.log("Status: Online");
      console.log("Database: Connected");
      console.log(
        "Database Name:",
        result.rows[0].database_name
      );
      console.log(`API: http://${HOST}:${PORT}/server/erp_api`);
      console.log("======================================");
    });

    server.on("error", async (error) => {
      console.error("Server Error:", error.code);
      await pool.end();
      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Unable to start backend:",
      error.code || error.message
    );

    await pool.end();
    process.exit(1);
  }
}

startServer();