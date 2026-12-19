"use strict";

const productService = require("../services/productService");

const {
    requirePermission
} = require("../middleware/permissionMiddleware");

async function getProducts(req, res) {

    try {

        const auth = await requirePermission(
            req,
            "inventory.view"
        );

        if (!auth.success) {
            res.writeHead(auth.statusCode, {
                "Content-Type": "application/json; charset=utf-8"
            });

            return res.end(JSON.stringify({
                success: false,
                message: auth.message
            }));
        }

        const products = await productService.getProducts();

        res.writeHead(200, {
            "Content-Type": "application/json; charset=utf-8"
        });

        return res.end(JSON.stringify({
            success: true,
            total: products.length,
            data: products
        }));

    } catch (error) {

        console.error(
            "PRODUCT API ERROR:",
            error.code || error.name
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        return res.end(JSON.stringify({
            success: false,
            message: "Unable to retrieve products"
        }));

    }
}

module.exports = {
    getProducts
};