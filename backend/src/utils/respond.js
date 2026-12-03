"use strict";
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(body), "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS" });
  res.end(body);
}
function ok(res, data, status = 200) { sendJson(res, status, { ok: true, data }); }
function fail(res, status, code, message) { sendJson(res, status, { ok: false, error: { code, message } }); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 1000000) req.destroy(); });
    req.on("end", () => { if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch { reject(new Error("INVALID_JSON")); } });
    req.on("error", reject);
  });
}
const gbp = (p) => "£" + (p / 100).toFixed(2).replace(/\.00$/, "");
module.exports = { sendJson, ok, fail, readBody, gbp };
