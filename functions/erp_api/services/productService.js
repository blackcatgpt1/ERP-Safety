'use strict';

const { initialize } = require('../config/database');

async function getProducts(req) {
    const app = initialize(req);

    const result = await app.zcql().executeZCQLQuery(
        'SELECT * FROM ERP_Products LIMIT 0, 100'
    );

    return result.map(row => row.ERP_Products);
}

module.exports = {
    getProducts
};