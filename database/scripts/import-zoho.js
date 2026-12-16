const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Client } = require("pg");
const { parse } = require("csv-parse/sync");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const IMPORT_DIR = path.resolve(
    __dirname,
    "../imports/zoho_crm/extracted"
);

const DRY_RUN = !process.argv.includes("--execute");

const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === "true",
    connectionTimeoutMillis: 5000
});

// ค้นหาไฟล์ CSV ทุกโฟลเดอร์
function findCSVFiles(directory) {
    let files = [];

    for (const item of fs.readdirSync(directory, {
        withFileTypes: true
    })) {
        const fullPath = path.join(directory, item.name);

        if (item.isDirectory()) {
            files.push(...findCSVFiles(fullPath));
        } else if (item.name.toLowerCase().endsWith(".csv")) {
            files.push(fullPath);
        }
    }

    return files.sort();
}

// รองรับชื่อคอลัมน์ซ้ำ
function normalizeHeaders(headers) {
    const used = new Set();

    return headers.map((header, index) => {
        const base = header || `column_${index + 1}`;
        let key = base;
        let count = 2;

        while (used.has(key)) {
            key = `${base}__${count++}`;
        }

        used.add(key);
        return key;
    });
}

// อ่านข้อมูล CSV โดยรักษาค่า ID เป็นข้อความ
function readCSV(file) {
    const content = fs.readFileSync(file, "utf8");

    const rows = parse(content, {
        bom: true,
        skip_empty_lines: true,
        relax_column_count: false,
        cast: false
    });

    if (rows.length === 0) {
        return { headers: [], records: [] };
    }

    const headers = normalizeHeaders(rows[0]);

    const records = rows.slice(1).map(row =>
        Object.fromEntries(
            headers.map((header, index) => [
                header,
                row[index] ?? ""
            ])
        )
    );

    return { headers, records };
}

// ตรวจสอบ Record ID
function getExternalId(record) {
    const candidates = [
        "ID ระเบียน",
        "Record Id",
        "Record ID",
        "Module Id",
        "Field Id",
        "Layout Id",
        "Convert.id",
        "DealContactRole Id",
        "Sticky.id",
        "Tag Id",
        "Currency Id",
        "Territory Id",
        "Language Id",
        "ID",
        "Id"
    ];

    for (const key of candidates) {
        if (record[key]) {
            return String(record[key]);
        }
    }

    return null;
}

async function main() {
    let connected = false;

    try {
        console.log("=====================================");
        console.log(" SAFETY ERP - ZOHO CRM IMPORT ENGINE");
        console.log("=====================================");

        console.log("Mode:", DRY_RUN ? "DRY RUN" : "EXECUTE");

        if (!fs.existsSync(IMPORT_DIR)) {
            throw new Error("Import directory not found");
        }

        const files = findCSVFiles(IMPORT_DIR);

        console.log("CSV Files:", files.length);

        await client.connect();
        connected = true;

        const sourceResult = await client.query(`
            SELECT id
            FROM integration.data_sources
            WHERE source_code = $1
              AND is_active = TRUE
        `, ["zoho_crm"]);

        if (sourceResult.rowCount !== 1) {
            throw new Error("Zoho CRM source not found");
        }

        const sourceId = sourceResult.rows[0].id;

        let totalRecords = 0;
        const summary = [];

        for (const file of files) {
            const fileName = path.basename(file);

            const moduleName = fileName.replace(
                /_\d+\.csv$/i,
                ""
            );

            const { headers, records } = readCSV(file);

            const checksum = crypto
                .createHash("sha256")
                .update(fs.readFileSync(file))
                .digest("hex");

            totalRecords += records.length;

            const jobFileName = `${fileName}#${checksum}`;

            let status = "DRY_RUN";

            if (!DRY_RUN) {
                await client.query("BEGIN");

                try {
                    // ป้องกันการ Import ไฟล์เดียวกันพร้อมกัน
                    await client.query(`
                        SELECT pg_advisory_xact_lock(
                            hashtextextended($1::text, 0)
                        )
                    `, [`zoho_crm:${jobFileName}`]);

                    const existing = await client.query(`
                        SELECT id
                        FROM integration.migration_jobs
                        WHERE source_id = $1
                          AND file_name = $2
                          AND status = 'completed'
                        LIMIT 1
                    `, [sourceId, jobFileName]);

                    if (existing.rowCount > 0) {
                        await client.query("COMMIT");
                        status = "SKIPPED";
                    } else {
                        const job = await client.query(`
                            INSERT INTO integration.migration_jobs (
                                source_id,
                                module_name,
                                import_method,
                                file_name,
                                status,
                                total_records,
                                started_at
                            )
                            VALUES (
                                $1, $2, 'CSV', $3,
                                'processing', $4, NOW()
                            )
                            RETURNING id
                        `, [
                            sourceId,
                            moduleName,
                            jobFileName,
                            records.length
                        ]);

                        const jobId = job.rows[0].id;

                        for (const record of records) {
                            await client.query(`
                                INSERT INTO staging.raw_records (
                                    job_id,
                                    external_id,
                                    source_module,
                                    raw_data,
                                    processing_status
                                )
                                VALUES (
                                    $1, $2, $3,
                                    $4::jsonb, 'pending'
                                )
                            `, [
                                jobId,
                                getExternalId(record),
                                moduleName,
                                JSON.stringify(record)
                            ]);
                        }

                        await client.query(`
                            UPDATE integration.migration_jobs
                            SET status = 'completed',
                                success_records = $2,
                                failed_records = 0,
                                completed_at = NOW()
                            WHERE id = $1
                        `, [jobId, records.length]);

                        await client.query("COMMIT");
                        status = "IMPORTED";
                    }
                } catch (error) {
                    await client.query("ROLLBACK");
                    throw error;
                }
            }

            summary.push({
                File: fileName,
                Records: records.length,
                Fields: headers.length,
                Status: status
            });
        }

        console.table(summary);

        console.log("=====================================");
        console.log("Total CSV Files:", files.length);
        console.log("Total Records:", totalRecords);
        console.log(
            DRY_RUN
                ? "DRY RUN COMPLETED"
                : "IMPORT COMPLETED"
        );
        console.log("=====================================");

    } catch (error) {
        console.error("IMPORT FAILED:", error.message);
        process.exitCode = 1;
    } finally {
        if (connected) {
            await client.end();
        }
    }
}

main();