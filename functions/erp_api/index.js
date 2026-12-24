'use strict';

const adminRoutes = require("./routes/adminRoutes");
const authController = require("./controllers/authController");
const crmRoutes = require("./routes/crmRoutes");
const productController = require('./controllers/productController');
const localAuthRoutes = require("./routes/localAuthRoutes");
const passkeyRoutes = require("./routes/passkeyRoutes");
const directMessageRoutes = require("./routes/directMessageRoutes");
const channelRoutes = require("./routes/channelRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const callRoutes = require("./routes/callRoutes");
const profileRoutes = require("./routes/profileRoutes");

module.exports = async (req, res) => {

    const path = new URL(
        req.url,
        'http://localhost'
    ).pathname;

    const sendJSON = (statusCode, data) => {
        res.writeHead(statusCode, {
            'Content-Type': 'application/json; charset=utf-8'
        });

        res.end(JSON.stringify(data));
    };

    if (req.method === 'GET' && path === '/') {
        return sendJSON(200, {
            success: true,
            application: 'Safety ERP',
            version: '1.0.0',
            status: 'online',
            message: 'ERP Backend API is running'
        });
    }

    if (req.method === 'GET' && path === '/health') {
        return sendJSON(200, {
            success: true,
            status: 'healthy',
            runtime: process.version
        });
    }

    if (req.method === 'GET' && path === '/products') {
        return productController.getProducts(req, res);
    }

    if (
    req.method === "GET" &&
    path === "/auth/me"
) {
    return authController.getCurrentUser(req, res);
}

    // SECURITY KEY / PASSKEY ROUTES

if (await passkeyRoutes(req, res, path)) {
    return;
}

// LOCAL AUTHENTICATION ROUTES

if (await localAuthRoutes(req, res, path)) {
    return;
}

if (await profileRoutes(req, res, path)) {
    return;
}

if (await channelRoutes(req, res, path)) {
    return;
}

if (await callRoutes(req, res, path)) {
    return;
}

if (await reminderRoutes(req, res, path)) {
    return;
}

if (await directMessageRoutes(req, res, path)) {
    return;
}

if (await adminRoutes(req, res, path)) {
    return;
}

if (await crmRoutes(req, res, path)) {
    return;
}

    return sendJSON(404, {
        success: false,
        message: 'API endpoint not found'
    });
};
