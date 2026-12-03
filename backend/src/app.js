"use strict";
// HTTP app: explicit router over node:http + static serving of web/.
const fs = require("node:fs");
const path = require("node:path");
const { getDb } = require("./db");
const { seed } = require("./seed");
const { sendJson, ok, fail } = require("./utils/respond");
const { handleError } = require("./middleware/errors");
const routeModules = [require("./routes/auth"), require("./routes/classes"), require("./routes/bookings"), require("./routes/members"), require("./routes/memberships"), require("./routes/trainers"), require("./routes/progress"), require("./routes/misc")];
const routes = [];
for (const mod of routeModules) for (const e of mod) if (Array.isArray(e)) routes.push({ method: e[0], pattern: e[1], handlers: e.slice(2) });
function match(pattern, pathname) {
  const p = pattern.split("/").filter(Boolean), a = pathname.split("/").filter(Boolean);
  if (p.length !== a.length) return null; const params = {};
  for (let i = 0; i < p.length; i++) { if (p[i].startsWith(":")) params[p[i].slice(1)] = decodeURIComponent(a[i]); else if (p[i] !== a[i]) return null; }
  return params;
}
async function runHandlers(handlers, req, res, params) {
  let i = 0;
  async function next() { const h = handlers[i++]; if (!h) return; if (h.length >= 4 || h.name === "requireAuth" || h.name === "roleGuard") { let adv = false; await h(req, res, async () => { adv = true; await next(); }); return; } await h(req, res, params); }
  await next();
}
const WEB = path.join(__dirname, "..", "..", "web");
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml" };
function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.slice(1);
  if (rel.includes("..")) return false;
  const file = path.join(WEB, rel);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Content-Length": body.length });
  res.end(body); return true;
}
function createApp() {
  getDb(); seed();
  return async function app(req, res) {
    try {
      const url = new URL(req.url, "http://localhost");
      req.query = Object.fromEntries(url.searchParams.entries());
      if (req.method === "OPTIONS") return sendJson(res, 204, {});
      if (url.pathname === "/health" || url.pathname === "/api/v1/health") { const db = getDb(); return ok(res, { service: "ironworks-gym-management-api", status: "healthy", members: db.prepare("SELECT COUNT(*) AS n FROM members").get().n, sessions: db.prepare("SELECT COUNT(*) AS n FROM class_sessions").get().n, time: new Date().toISOString() }); }
      if (req.method === "GET" && !url.pathname.startsWith("/api/")) { if (serveStatic(req, res, url.pathname)) return; }
      for (const r of routes) { if (r.method !== req.method) continue; const params = match(r.pattern, url.pathname); if (params) { await runHandlers(r.handlers, req, res, params); return; } }
      return fail(res, 404, "NOT_FOUND", "Route not found: " + req.method + " " + url.pathname);
    } catch (err) { return handleError(res, err); }
  };
}
module.exports = { createApp, routes };
