"use strict";
const { getDb } = require("../db");
const { ok, fail, readBody } = require("../utils/respond");
const { verifyPassword, newToken } = require("../utils/tokens");
const { requireAuth } = require("../middleware/auth");
const { required } = require("../middleware/validate");
const TTL = Number(process.env.TOKEN_TTL_HOURS || 72);
function pub(u) { return { id: u.id, fullName: u.fullName, email: u.email, role: u.role, trainerId: u.trainerId || null }; }
async function login(req, res) {
  const body = await readBody(req);
  if (required(body, ["email", "password"]).length) return fail(res, 422, "VALIDATION", "Email and password are required.");
  const db = getDb();
  const u = db.prepare("SELECT * FROM staff_users WHERE email=? AND active=1").get(String(body.email).toLowerCase());
  if (!u || !verifyPassword(String(body.password), u.password_hash)) return fail(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  const token = newToken();
  db.prepare("INSERT INTO staff_sessions (token,user_id,expires_at) VALUES (?,?,datetime('now',?))").run(token, u.id, "+" + TTL + " hours");
  return ok(res, { token, user: pub({ id: u.id, fullName: u.full_name, email: u.email, role: u.role, trainerId: u.trainer_id }) });
}
function me(req, res) { return ok(res, { user: pub(req.user) }); }
function logout(req, res) { getDb().prepare("DELETE FROM staff_sessions WHERE token=?").run(req.token); return ok(res, { signedOut: true }); }
function staffList(req, res) { const rows = getDb().prepare("SELECT id,full_name,email,role,trainer_id,active FROM staff_users ORDER BY id").all(); return ok(res, { staff: rows.map((r) => ({ id: r.id, fullName: r.full_name, email: r.email, role: r.role, trainerId: r.trainer_id, active: Boolean(r.active) })) }); }
module.exports = [
  ["POST", "/api/v1/auth/login", login],
  ["GET", "/api/v1/auth/me", requireAuth, me],
  ["POST", "/api/v1/auth/logout", requireAuth, logout],
  ["GET", "/api/v1/staff", requireAuth, staffList],
];
