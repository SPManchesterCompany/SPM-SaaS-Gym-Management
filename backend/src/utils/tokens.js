"use strict";
// scrypt password hashing + opaque session tokens + IW- references (node:crypto only).
const crypto = require("node:crypto");
function hashPassword(password) { const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + crypto.scryptSync(password, salt, 64).toString("hex"); }
function verifyPassword(password, stored) { const [salt, hash] = String(stored).split(":"); if (!salt || !hash) return false; return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(hash, "hex")); }
function newToken() { return crypto.randomBytes(32).toString("hex"); }
function bookingReference() { return "IW-" + crypto.randomBytes(3).toString("hex").toUpperCase(); }
module.exports = { hashPassword, verifyPassword, newToken, bookingReference };
