"use strict";

const pool = require("../config/postgres");

async function getProducts() {

    const result = await pool.query(`
        SELECT
            id AS "ROWID",
            product_code AS "SKU",
            product_name AS "ProductName",
            category AS "Category",
            manufacturer AS "Brand",
            unit AS "Unit",
            NULL::numeric AS "CostPrice",
            unit_price AS "SellingPrice",
            stock_quantity AS "StockQuantity",
            ordered_quantity AS "OrderedQuantity",
            demand_quantity AS "DemandQuantity",
            reorder_level AS "MinimumStock",
            is_active AS "IsActive",
            is_taxable AS "IsTaxable",
            currency_code AS "Currency",
            description AS "Description",
            created_at AS "CreatedAt",
            updated_at AS "UpdatedAt"

        FROM inventory.products

        ORDER BY product_name ASC, id ASC
    `);

    return result.rows;
}

module.exports = {
    getProducts
};