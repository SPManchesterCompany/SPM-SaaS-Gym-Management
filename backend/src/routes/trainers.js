"use strict";
const { getDb } = require("../db");
const { ok, fail, readBody } = require("../utils/respond");
const { requireAuth, requireRole } = require("../middleware/auth");
const { idParam, required } = require("../middleware/validate");
function shape(db, t) {
  const week = db.prepare("SELECT COUNT(*) AS n FROM class_sessions WHERE trainer_id=? AND status='scheduled' AND session_date BETWEEN date('now') AND date('now','+6 days')").get(t.id).n;
  return { id: t.id, name: t.name, title: t.title, specialism: t.specialism, bio: t.bio, yearsExperience: t.years_experience, rating: t.rating, certifications: t.certifications, classesThisWeek: week, active: Boolean(t.active) };
}
function list(req, res) { const db = getDb(); return ok(res, { trainers: db.prepare("SELECT * FROM trainers WHERE active=1 ORDER BY name").all().map((t) => shape(db, t)) }); }
function getOne(req, res, p) {
  const db = getDb(); const t = db.prepare("SELECT * FROM trainers WHERE id=?").get(idParam(p.id) || 0); if (!t) return fail(res, 404, "NOT_FOUND", "Trainer not found.");
  const schedule = db.prepare("SELECT cs.id, cs.session_date, cs.start_time, cs.studio, cs.capacity, ct.name AS class_name FROM class_sessions cs JOIN class_types ct ON ct.id=cs.class_type_id WHERE cs.trainer_id=? AND cs.status='scheduled' AND cs.session_date>=date('now') ORDER BY cs.session_date, cs.start_time LIMIT 30").all(t.id);
  return ok(res, { trainer: shape(db, t), schedule: schedule.map((s) => ({ sessionId: s.id, className: s.class_name, date: s.session_date, startTime: s.start_time, studio: s.studio, capacity: s.capacity })) });
}
async function create(req, res) {
  const b = await readBody(req); if (required(b, ["name", "title", "specialism"]).length) return fail(res, 422, "VALIDATION", "name, title and specialism are required.");
  const db = getDb(); const i = db.prepare("INSERT INTO trainers (name,title,specialism,bio,years_experience,rating,certifications) VALUES (?,?,?,?,?,?,?)").run(String(b.name), String(b.title), String(b.specialism), String(b.bio || ""), Number(b.yearsExperience || 0), Number(b.rating || 5.0), String(b.certifications || ""));
  return ok(res, { trainer: shape(db, db.prepare("SELECT * FROM trainers WHERE id=?").get(Number(i.lastInsertRowid))) }, 201);
}
module.exports = [
  ["GET", "/api/v1/trainers", requireAuth, list],
  ["GET", "/api/v1/trainers/:id", requireAuth, getOne],
  ["POST", "/api/v1/trainers", requireAuth, requireRole("manager"), create],
];
