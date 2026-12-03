"use strict";
// Bearer-token staff authentication with roles: manager / reception / trainer.
const { getDb } = require("../db");
const { fail } = require("../utils/respond");
function requireAuth(req, res, next) {
  const header = req.headers["authorization"] || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return fail(res, 401, "UNAUTHORISED", "Sign in is required for this action.");
  const row = getDb().prepare("SELECT u.id, u.full_name, u.email, u.role, u.trainer_id FROM staff_sessions s JOIN staff_users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > datetime('now')").get(token);
  if (!row) return fail(res, 401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  req.user = { id: row.id, fullName: row.full_name, email: row.email, role: row.role, trainerId: row.trainer_id };
  req.token = token;
  return next();
}
function requireRole(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) return fail(res, 401, "UNAUTHORISED", "Sign in is required for this action.");
    if (!roles.includes(req.user.role)) return fail(res, 403, "FORBIDDEN", "Your role (" + req.user.role + ") cannot perform this action.");
    return next();
  };
}
module.exports = { requireAuth, requireRole };
