'use strict';

const productService = require('../services/productService');

async function getProducts(req, res) {
    try {
        const products = await productService.getProducts(req);

        res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8'
        });

        res.end(JSON.stringify({
            success: true,
            total: products.length,
            data: products
        }));

    } catch (error) {
        console.error('Database Error:', error);

        res.writeHead(500, {
            'Content-Type': 'application/json; charset=utf-8'
        });

        res.end(JSON.stringify({
            success: false,
            message: 'Unable to retrieve products'
        }));
    }
}

module.exports = {
    getProducts
};