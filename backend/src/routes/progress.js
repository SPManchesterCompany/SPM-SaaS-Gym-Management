"use strict";
// Member progress: totals computed live from the workout log.
const { getDb } = require("../db");
const { ok, fail, readBody } = require("../utils/respond");
const { requireAuth } = require("../middleware/auth");
const { idParam, isDate, required } = require("../middleware/validate");
function totals(db, memberId) {
  const t = db.prepare("SELECT COUNT(*) AS sessions, COALESCE(SUM(duration_minutes),0) AS minutes, COALESCE(SUM(calories),0) AS calories, COALESCE(SUM(sets*reps*load_kg),0) AS volume_kg FROM workouts WHERE member_id=?").get(memberId);
  const week = db.prepare("SELECT COUNT(*) AS n FROM workouts WHERE member_id=? AND workout_date>=date('now','-6 days')").get(memberId);
  const classes = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE member_id=? AND status IN ('confirmed','attended')").get(memberId).n;
  const best = db.prepare("SELECT exercise, MAX(load_kg) AS best_load_kg, COUNT(*) AS entries FROM workouts WHERE member_id=? GROUP BY exercise ORDER BY best_load_kg DESC").all(memberId);
  return { memberId, totalSessions: t.sessions, totalMinutes: t.minutes, totalCalories: t.calories, totalVolumeKg: Math.round(t.volume_kg), sessionsThisWeek: week.n, weeklyGoal: 4, weeklyGoalPct: Math.min(100, Math.round((week.n / 4) * 100)), classBookings: classes, bestLifts: best.map((b) => ({ exercise: b.exercise, bestLoadKg: b.best_load_kg, entries: b.entries })) };
}
function getProgress(req, res, p) {
  const db = getDb(); const id = idParam(p.id);
  if (!id || !db.prepare("SELECT id FROM members WHERE id=?").get(id)) return fail(res, 404, "NOT_FOUND", "Member not found.");
  const rows = db.prepare("SELECT * FROM workouts WHERE member_id=? ORDER BY workout_date DESC, id DESC LIMIT 100").all(id);
  return ok(res, { progress: totals(db, id), workouts: rows.map((w) => ({ id: w.id, date: w.workout_date, exercise: w.exercise, sets: w.sets, reps: w.reps, loadKg: w.load_kg, volumeKg: Math.round(w.sets * w.reps * w.load_kg), durationMinutes: w.duration_minutes, calories: w.calories, notes: w.notes })) });
}
function allProgress(req, res) { const db = getDb(); return ok(res, { progress: db.prepare("SELECT id FROM members WHERE status='active' ORDER BY id").all().map((m) => totals(db, m.id)) }); }
async function addWorkout(req, res, p) {
  const b = await readBody(req); const db = getDb(); const id = idParam(p.id);
  if (!id || !db.prepare("SELECT id FROM members WHERE id=?").get(id)) return fail(res, 404, "NOT_FOUND", "Member not found.");
  if (required(b, ["exercise"]).length) return fail(res, 422, "VALIDATION", "exercise is required.");
  const date = isDate(b.date || "") ? b.date : new Date().toISOString().slice(0, 10);
  const i = db.prepare("INSERT INTO workouts (member_id,workout_date,exercise,sets,reps,load_kg,duration_minutes,calories,notes) VALUES (?,?,?,?,?,?,?,?,?)").run(id, date, String(b.exercise), Number(b.sets || 0), Number(b.reps || 0), Number(b.loadKg || 0), Number(b.durationMinutes || 0), Number(b.calories || 0), String(b.notes || ""));
  return ok(res, { workoutId: Number(i.lastInsertRowid), progress: totals(db, id) }, 201);
}
module.exports = [
  ["GET", "/api/v1/progress", requireAuth, allProgress],
  ["GET", "/api/v1/members/:id/progress", requireAuth, getProgress],
  ["POST", "/api/v1/members/:id/workouts", requireAuth, addWorkout],
];
