const http = require("node:http");
const handler = require("./index");

const PORT = Number(process.env.PORT || 3000);

const HOST =
    process.env.HOST ||
    (
        process.env.RENDER === "true" ||
        process.env.NODE_ENV === "production"
            ? "0.0.0.0"
            : "127.0.0.1"
    );
    
const PREFIX = "/server/erp_api";

const server = http.createServer(async (req, res) => {

    if (
        req.url !== PREFIX &&
        !req.url.startsWith(PREFIX + "/")
    ) {
        res.writeHead(404);
        return res.end("Not found");
    }

    req.url = req.url.slice(PREFIX.length) || "/";

    try {

        await handler(req, res);

    } catch (error) {

        console.error("Server Error:", error.message);

        if (!res.headersSent) {
            res.writeHead(500, {
                "Content-Type": "application/json"
            });
        }

        res.end(JSON.stringify({
            success: false,
            message: "Internal Server Error"
        }));

    }

});

server.listen(PORT, HOST, () => {

    console.log("==================================");
    console.log("Safety ERP Backend");
    console.log(`Server: http://127.0.0.1:${PORT}`);
    console.log("Status: Running");
    console.log("==================================");

});