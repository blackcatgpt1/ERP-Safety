"use strict";

const productService = require("../services/productService");

const {
    requirePermission
} = require("../middleware/permissionMiddleware");

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    return res.end(JSON.stringify(data));
}

async function getProducts(req, res) {
    try {
        const auth = await requirePermission(
            req,
            "inventory.view"
        );

        if (!auth.success) {
            return sendJSON(res, auth.statusCode, {
                success: false,
                message: auth.message
            });
        }

        const products = await productService.getProducts();

        return sendJSON(res, 200, {
            success: true,
            total: products.length,
            data: products
        });

    } catch (error) {
        console.error(
            "Inventory Error:",
            error.code || error.name
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Unable to retrieve products"
        });
    }
}

module.exports = {
    getProducts
};