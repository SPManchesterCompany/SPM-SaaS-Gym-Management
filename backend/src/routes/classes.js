"use strict";
// Class types, programme (sessions) and trainer-clash protection.
const { getDb } = require("../db");
const { ok, fail, readBody, gbp } = require("../utils/respond");
const { requireAuth, requireRole } = require("../middleware/auth");
const { idParam, isDate, isTime, required, toMinutes } = require("../middleware/validate");

function sessionShape(db, s) {
  const booked = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE session_id=? AND status IN ('confirmed','attended')").get(s.id).n;
  const waiting = db.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE session_id=?").get(s.id).n;
  return { id: s.id, classTypeId: s.class_type_id, className: s.class_name, category: s.category, durationMinutes: s.duration_minutes, intensity: s.intensity, trainerId: s.trainer_id, trainerName: s.trainer_name, date: s.session_date, startTime: s.start_time, studio: s.studio, capacity: s.capacity, booked, spacesLeft: Math.max(0, s.capacity - booked), waitlistCount: waiting, status: s.status, fillPct: s.capacity ? Math.round((booked / s.capacity) * 100) : 0 };
}
const SEL = "SELECT cs.*, ct.name AS class_name, ct.category, ct.duration_minutes, ct.intensity, t.name AS trainer_name FROM class_sessions cs JOIN class_types ct ON ct.id=cs.class_type_id JOIN trainers t ON t.id=cs.trainer_id";
function listTypes(req, res) { const rows = getDb().prepare("SELECT * FROM class_types WHERE active=1 ORDER BY name").all(); return ok(res, { classTypes: rows.map((c) => ({ id: c.id, name: c.name, category: c.category, description: c.description, durationMinutes: c.duration_minutes, intensity: c.intensity, caloriesEstimate: c.calories_estimate, defaultCapacity: c.default_capacity, popular: Boolean(c.popular) })) }); }
async function createType(req, res) {
  const b = await readBody(req); if (required(b, ["name", "category", "durationMinutes"]).length) return fail(res, 422, "VALIDATION", "name, category and durationMinutes are required.");
  const db = getDb();
  try { const i = db.prepare("INSERT INTO class_types (name,category,description,duration_minutes,intensity,calories_estimate,default_capacity,popular) VALUES (?,?,?,?,?,?,?,?)").run(String(b.name), String(b.category), String(b.description || ""), Number(b.durationMinutes), String(b.intensity || "Moderate"), Number(b.caloriesEstimate || 0), Number(b.defaultCapacity || 16), b.popular ? 1 : 0); return ok(res, { id: Number(i.lastInsertRowid) }, 201); }
  catch { return fail(res, 409, "DUPLICATE", "A class type with this name already exists."); }
}
function listSessions(req, res) {
  const db = getDb(); let sql = SEL + " WHERE cs.status='scheduled'"; const args = [];
  if (req.query.date) { sql += " AND cs.session_date=?"; args.push(req.query.date); }
  if (req.query.from) { sql += " AND cs.session_date>=?"; args.push(req.query.from); }
  if (req.query.trainerId) { sql += " AND cs.trainer_id=?"; args.push(Number(req.query.trainerId)); }
  sql += " ORDER BY cs.session_date, cs.start_time LIMIT 200";
  return ok(res, { sessions: db.prepare(sql).all(...args).map((s) => sessionShape(db, s)) });
}
function getSession(req, res, p) {
  const db = getDb(); const id = idParam(p.id); const s = id && db.prepare(SEL + " WHERE cs.id=?").get(id);
  if (!s) return fail(res, 404, "NOT_FOUND", "Class session not found.");
  const bookings = db.prepare("SELECT b.id,b.reference,b.status,b.source,b.created_at,m.id AS member_id,m.full_name,m.email FROM bookings b JOIN members m ON m.id=b.member_id WHERE b.session_id=? ORDER BY b.id").all(id);
  const waitlist = db.prepare("SELECT w.id,w.created_at,m.id AS member_id,m.full_name,m.email FROM waitlist w JOIN members m ON m.id=w.member_id WHERE w.session_id=? ORDER BY w.created_at,w.id").all(id);
  return ok(res, { session: sessionShape(db, s), bookings: bookings.map((b) => ({ id: b.id, reference: b.reference, status: b.status, source: b.source, createdAt: b.created_at, member: { id: b.member_id, fullName: b.full_name, email: b.email } })), waitlist: waitlist.map((w, i) => ({ id: w.id, position: i + 1, joinedAt: w.created_at, member: { id: w.member_id, fullName: w.full_name, email: w.email } })) });
}
async function createSession(req, res) {
  const b = await readBody(req);
  if (required(b, ["classTypeId", "trainerId", "date", "startTime"]).length || !isDate(b.date) || !isTime(b.startTime)) return fail(res, 422, "VALIDATION", "classTypeId, trainerId, a valid date (YYYY-MM-DD) and startTime (HH:MM) are required.");
  const db = getDb();
  const ct = db.prepare("SELECT * FROM class_types WHERE id=? AND active=1").get(Number(b.classTypeId));
  const tr = db.prepare("SELECT * FROM trainers WHERE id=? AND active=1").get(Number(b.trainerId));
  if (!ct || !tr) return fail(res, 422, "VALIDATION", "Class type or trainer not found.");
  const cap = Number(b.capacity || ct.default_capacity);
  // Trainer clash: overlapping session for same trainer on same date.
  const start = toMinutes(b.startTime), end = start + ct.duration_minutes;
  const clash = db.prepare(SEL + " WHERE cs.trainer_id=? AND cs.session_date=? AND cs.status='scheduled'").all(tr.id, b.date)
    .find((s) => { const ss = toMinutes(s.start_time); return start < ss + s.duration_minutes && ss < end; });
  if (clash) return fail(res, 409, "TRAINER_CLASH", tr.name + " is already scheduled for " + clash.class_name + " at " + clash.start_time + " on " + b.date + ".");
  const i = db.prepare("INSERT INTO class_sessions (class_type_id,trainer_id,session_date,start_time,studio,capacity) VALUES (?,?,?,?,?,?)").run(ct.id, tr.id, b.date, b.startTime, String(b.studio || "Main Floor"), cap);
  const s = db.prepare(SEL + " WHERE cs.id=?").get(Number(i.lastInsertRowid));
  return ok(res, { session: sessionShape(db, s) }, 201);
}
async function cancelSession(req, res, p) {
  const db = getDb(); const id = idParam(p.id);
  const info = db.prepare("UPDATE class_sessions SET status='cancelled' WHERE id=? AND status='scheduled'").run(id || 0);
  if (!info.changes) return fail(res, 404, "NOT_FOUND", "Scheduled session not found.");
  db.prepare("INSERT INTO notifications (audience,type,title,body) VALUES ('staff','operations','Class session cancelled','Session #" + id + " was cancelled from the programme.')").run();
  return ok(res, { cancelled: true });
}
module.exports = [
  ["GET", "/api/v1/class-types", requireAuth, listTypes],
  ["POST", "/api/v1/class-types", requireAuth, requireRole("manager"), createType],
  ["GET", "/api/v1/sessions", requireAuth, listSessions],
  ["GET", "/api/v1/sessions/:id", requireAuth, getSession],
  ["POST", "/api/v1/sessions", requireAuth, requireRole("manager", "reception"), createSession],
  ["PATCH", "/api/v1/sessions/:id/cancel", requireAuth, requireRole("manager", "reception"), cancelSession],
];
module.exports.sessionShape = sessionShape; module.exports.SEL = SEL;
