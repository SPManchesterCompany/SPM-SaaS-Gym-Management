"use strict";
const { getDb } = require("../db");
const { ok, fail, readBody, gbp } = require("../utils/respond");
const { requireAuth, requireRole } = require("../middleware/auth");
const { idParam, isEmail, required } = require("../middleware/validate");
function shape(db, m) {
  const mem = db.prepare("SELECT ms.*, p.name AS plan_name, p.monthly_price_pence FROM memberships ms JOIN plans p ON p.id=ms.plan_id WHERE ms.member_id=? AND ms.status='active'").get(m.id);
  const bookings = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE member_id=? AND status='confirmed'").get(m.id).n;
  return { id: m.id, fullName: m.full_name, email: m.email, phone: m.phone, dateOfBirth: m.date_of_birth, goal: m.goal, status: m.status, joinedAt: m.joined_at, upcomingBookings: bookings, activeMembership: mem ? { id: mem.id, planId: mem.plan_id, planName: mem.plan_name, monthlyPricePence: mem.monthly_price_pence, monthlyPriceGbp: gbp(mem.monthly_price_pence), startedAt: mem.started_at } : null };
}
function list(req, res) {
  const db = getDb(); let sql = "SELECT * FROM members"; const args = [];
  if (req.query.search) { sql += " WHERE (full_name LIKE ? OR email LIKE ?)"; args.push("%" + req.query.search + "%", "%" + req.query.search + "%"); }
  sql += " ORDER BY full_name";
  return ok(res, { members: db.prepare(sql).all(...args).map((m) => shape(db, m)) });
}
async function create(req, res) {
  const b = await readBody(req);
  if (required(b, ["fullName", "email"]).length || !isEmail(b.email || "")) return fail(res, 422, "VALIDATION", "A member name and a valid email are required.");
  const db = getDb();
  if (db.prepare("SELECT id FROM members WHERE email=?").get(String(b.email).toLowerCase())) return fail(res, 409, "EMAIL_IN_USE", "A member with this email already exists.");
  const i = db.prepare("INSERT INTO members (full_name,email,phone,date_of_birth,goal) VALUES (?,?,?,?,?)").run(String(b.fullName).trim(), String(b.email).toLowerCase(), String(b.phone || ""), String(b.dateOfBirth || ""), String(b.goal || ""));
  return ok(res, { member: shape(db, db.prepare("SELECT * FROM members WHERE id=?").get(Number(i.lastInsertRowid))) }, 201);
}
function getOne(req, res, p) { const db = getDb(); const m = db.prepare("SELECT * FROM members WHERE id=?").get(idParam(p.id) || 0); if (!m) return fail(res, 404, "NOT_FOUND", "Member not found."); return ok(res, { member: shape(db, m) }); }
async function update(req, res, p) {
  const b = await readBody(req); const db = getDb(); const id = idParam(p.id);
  const m = id && db.prepare("SELECT * FROM members WHERE id=?").get(id); if (!m) return fail(res, 404, "NOT_FOUND", "Member not found.");
  db.prepare("UPDATE members SET full_name=?, phone=?, goal=?, status=? WHERE id=?").run(String(b.fullName || m.full_name), String(b.phone ?? m.phone), String(b.goal ?? m.goal), ["active", "paused", "left"].includes(b.status) ? b.status : m.status, id);
  return ok(res, { member: shape(db, db.prepare("SELECT * FROM members WHERE id=?").get(id)) });
}
function memberBookings(req, res, p) {
  const db = getDb(); const rows = db.prepare("SELECT * FROM bookings WHERE member_id=? ORDER BY id DESC").all(idParam(p.id) || 0);
  return ok(res, { bookings: rows.map((b) => ({ id: b.id, reference: b.reference, status: b.status, source: b.source, sessionId: b.session_id, createdAt: b.created_at })) });
}
module.exports = [
  ["GET", "/api/v1/members", requireAuth, list],
  ["POST", "/api/v1/members", requireAuth, requireRole("manager", "reception"), create],
  ["GET", "/api/v1/members/:id", requireAuth, getOne],
  ["PUT", "/api/v1/members/:id", requireAuth, requireRole("manager", "reception"), update],
  ["GET", "/api/v1/members/:id/bookings", requireAuth, memberBookings],
];
module.exports.shape = shape;
