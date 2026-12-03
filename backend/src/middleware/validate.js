"use strict";
function isEmail(v) { return typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function isDate(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)); }
function isTime(v) { return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v); }
function required(body, fields) { return fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === ""); }
function idParam(v) { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; }
function toMinutes(t) { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; }
module.exports = { isEmail, isDate, isTime, required, idParam, toMinutes };
