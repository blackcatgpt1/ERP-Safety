"use strict";

const pool = require("../config/postgres");

async function getProducts() {
    const result = await pool.query(`
        SELECT
            id AS "ROWID",
            product_code AS "SKU",
            product_name AS "ProductName",
            manufacturer AS "Brand",
            category AS "Category",
            unit AS "Unit",
            unit_price AS "UnitPrice",
            currency_code AS "Currency",
            is_active AS "IsActive",
            NULL::numeric AS "CostPrice",
            NULL::numeric AS "SellingPrice",
            NULL::numeric AS "StockQuantity",
            NULL::numeric AS "MinimumStock"
        FROM inventory.products
        ORDER BY product_name ASC
    `);

    return result.rows;
}

module.exports = {
    getProducts
};