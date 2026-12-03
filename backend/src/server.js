"use strict";
// IronWorks Gym Management SaaS — server entry point. Zero-dependency.
// Start: node src/server.js  (PORT env, default 4103). Serves API + web/.
const http = require("node:http");
const { createApp } = require("./app");
const PORT = Number(process.env.PORT || 4103);
const HOST = process.env.HOST || "0.0.0.0";
const server = http.createServer(createApp());
server.listen(PORT, HOST, () => {
  console.log("IronWorks Gym Management listening on http://" + HOST + ":" + PORT);
  console.log("Dashboard: http://localhost:" + PORT + "/  ·  Health: GET /health");
});
process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));
