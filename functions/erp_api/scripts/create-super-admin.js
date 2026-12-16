"use strict";

const { Client } = require("pg");
const readline = require("node:readline/promises");

const {
    stdin: input,
    stdout: output
} = require("node:process");

const {
    hashPassword
} = require("../utils/password");

const rl = readline.createInterface({
    input,
    output
});

async function hiddenQuestion(prompt) {

    const muted = new (require("node:stream").Writable)({
        write(chunk, encoding, callback) {
            callback();
        }
    });

    output.write(prompt);

    const secret = readline.createInterface({
        input,
        output: muted,
        terminal: true
    });

    try {
        return await secret.question("");
    } finally {
        secret.close();
        output.write("\n");
    }
}

async function main() {

    let client;

    console.log("=====================================");
    console.log(" SAFETY ERP - CREATE SUPER ADMIN");
    console.log("=====================================");

    try {

        const email = (
            await rl.question("ERP Email: ")
        ).trim().toLowerCase();

        const username = (
            await rl.question("Username: ")
        ).trim().toLowerCase();

        const firstName = (
            await rl.question("First Name: ")
        ).trim();

        const lastName = (
            await rl.question("Last Name: ")
        ).trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Invalid email address");
        }

        if (!/^[a-z0-9_.-]{3,64}$/.test(username)) {
            throw new Error("Invalid username");
        }

        rl.close();

        const password = await hiddenQuestion(
            "ERP Password (minimum 12 characters): "
        );

        const confirmPassword = await hiddenQuestion(
            "Confirm ERP Password: "
        );

        if (password !== confirmPassword) {
            throw new Error("Passwords do not match");
        }

        const dbPassword = await hiddenQuestion(
            "PostgreSQL safety_admin Password: "
        );

        const passwordHash = await hashPassword(password);

        client = new Client({
            host: "127.0.0.1",
            port: 5432,
            database: "safety_erp",
            user: "safety_admin",
            password: dbPassword,
            connectionTimeoutMillis: 5000
        });

        await client.connect();

        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE erp_admin");

        const existing = await client.query(`
            SELECT id
            FROM auth.users
            WHERE email = $1
               OR username = $2
        `, [email, username]);

        if (existing.rowCount > 0) {
            throw new Error("Email or username already exists");
        }

        const roleResult = await client.query(`
            SELECT id
            FROM auth.roles
            WHERE role_code = 'super_admin'
              AND is_active = TRUE
        `);

        if (roleResult.rowCount !== 1) {
            throw new Error("Super Admin role not found");
        }

        const staffResult = await client.query(`
            SELECT id
            FROM core.staff_directory
            WHERE LOWER(BTRIM(email)) = $1
        `, [email]);

        if (staffResult.rowCount > 1) {
            throw new Error("Duplicate staff email");
        }

        const staffId =
            staffResult.rows[0]?.id || null;

        const userResult = await client.query(`
            INSERT INTO auth.users (
                staff_id,
                email,
                username,
                password_hash,
                first_name,
                last_name,
                is_active,
                is_verified,
                must_change_password,
                password_changed_at
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                TRUE, TRUE, FALSE, NOW()
            )
            RETURNING id, email, username
        `, [
            staffId,
            email,
            username,
            passwordHash,
            firstName,
            lastName
        ]);

        const user = userResult.rows[0];

        await client.query(`
            INSERT INTO auth.user_roles (
                user_id,
                role_id
            )
            VALUES ($1, $2)
        `, [
            user.id,
            roleResult.rows[0].id
        ]);

        await client.query("COMMIT");

        console.log("\n=====================================");
        console.log("SUPER ADMIN CREATED SUCCESSFULLY");
        console.log("=====================================");
        console.log("User ID:", user.id);
        console.log("Email:", user.email);
        console.log("Username:", user.username);
        console.log("Role: Super Admin");
        console.log("Status: Active");
        console.log("Staff Linked:", Boolean(staffId));

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("\nFAILED:", error.message);

        process.exitCode = 1;

    } finally {

        rl.close();

        if (client) {
            await client.end().catch(() => {});
        }
    }
}

main();