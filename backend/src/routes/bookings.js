"use strict";
// Bookings + waitlist. Capacity enforced server-side; cancellation promotes
// the waitlist head in the same request and notifies both members.
const { getDb } = require("../db");
const { ok, fail, readBody } = require("../utils/respond");
const { requireAuth } = require("../middleware/auth");
const { idParam, required } = require("../middleware/validate");
const { bookingReference } = require("../utils/tokens");

function confirmedCount(db, sessionId) { return db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE session_id=? AND status IN ('confirmed','attended')").get(sessionId).n; }
function notifyMember(db, memberId, type, title, body) { db.prepare("INSERT INTO notifications (audience,member_id,type,title,body) VALUES ('member',?,?,?,?)").run(memberId, type, title, body); }
function shape(db, b) {
  const s = db.prepare("SELECT cs.session_date,cs.start_time,cs.studio,ct.name AS class_name,t.name AS trainer_name FROM class_sessions cs JOIN class_types ct ON ct.id=cs.class_type_id JOIN trainers t ON t.id=cs.trainer_id WHERE cs.id=?").get(b.session_id);
  const m = db.prepare("SELECT id,full_name,email FROM members WHERE id=?").get(b.member_id);
  return { id: b.id, reference: b.reference, status: b.status, source: b.source, createdAt: b.created_at, member: m ? { id: m.id, fullName: m.full_name, email: m.email } : null, session: s ? { id: b.session_id, className: s.class_name, trainerName: s.trainer_name, date: s.session_date, startTime: s.start_time, studio: s.studio } : null };
}
async function createBooking(req, res) {
  const b = await readBody(req);
  if (required(b, ["memberId", "sessionId"]).length) return fail(res, 422, "VALIDATION", "memberId and sessionId are required.");
  const db = getDb();
  const member = db.prepare("SELECT * FROM members WHERE id=?").get(Number(b.memberId));
  const session = db.prepare("SELECT * FROM class_sessions WHERE id=? AND status='scheduled'").get(Number(b.sessionId));
  if (!member) return fail(res, 404, "NOT_FOUND", "Member not found.");
  if (!session) return fail(res, 404, "NOT_FOUND", "Scheduled class session not found.");
  if (db.prepare("SELECT id FROM bookings WHERE member_id=? AND session_id=? AND status IN ('confirmed','attended')").get(member.id, session.id))
    return fail(res, 409, "ALREADY_BOOKED", member.full_name + " is already booked into this class.");
  if (confirmedCount(db, session.id) >= session.capacity)
    return fail(res, 409, "CLASS_FULL", "This class is full. Join the waiting list and the member will be promoted automatically when a place frees up.");
  const ref = bookingReference();
  const info = db.prepare("INSERT INTO bookings (reference,member_id,session_id,status,source) VALUES (?,?,?,'confirmed',?)").run(ref, member.id, session.id, b.source === "member_app" ? "member_app" : "desk");
  notifyMember(db, member.id, "booking", "Booking confirmed — " + ref, "Your place is confirmed. Show reference " + ref + " at reception.");
  return ok(res, { booking: shape(db, db.prepare("SELECT * FROM bookings WHERE id=?").get(Number(info.lastInsertRowid))) }, 201);
}
function listBookings(req, res) {
  const db = getDb(); let sql = "SELECT * FROM bookings WHERE 1=1"; const args = [];
  if (req.query.memberId) { sql += " AND member_id=?"; args.push(Number(req.query.memberId)); }
  if (req.query.sessionId) { sql += " AND session_id=?"; args.push(Number(req.query.sessionId)); }
  if (req.query.status) { sql += " AND status=?"; args.push(req.query.status); }
  sql += " ORDER BY id DESC LIMIT 200";
  return ok(res, { bookings: db.prepare(sql).all(...args).map((b) => shape(db, b)) });
}
function getBooking(req, res, p) { const db = getDb(); const b = db.prepare("SELECT * FROM bookings WHERE id=?").get(idParam(p.id) || 0); if (!b) return fail(res, 404, "NOT_FOUND", "Booking not found."); return ok(res, { booking: shape(db, b) }); }
async function cancelBooking(req, res, p) {
  const db = getDb(); const id = idParam(p.id);
  const b = id && db.prepare("SELECT * FROM bookings WHERE id=?").get(id);
  if (!b) return fail(res, 404, "NOT_FOUND", "Booking not found.");
  if (b.status !== "confirmed") return fail(res, 409, "NOT_CANCELLABLE", "Only a confirmed booking can be cancelled.");
  db.prepare("UPDATE bookings SET status='cancelled', updated_at=datetime('now') WHERE id=?").run(id);
  notifyMember(db, b.member_id, "cancellation", "Booking cancelled — " + b.reference, "Booking " + b.reference + " has been cancelled and the place released.");
  let promoted = null;
  const head = db.prepare("SELECT * FROM waitlist WHERE session_id=? ORDER BY created_at, id LIMIT 1").get(b.session_id);
  if (head && confirmedCount(db, b.session_id) < (db.prepare("SELECT capacity FROM class_sessions WHERE id=?").get(b.session_id) || {}).capacity) {
    const ref = bookingReference();
    const info = db.prepare("INSERT INTO bookings (reference,member_id,session_id,status,source) VALUES (?,?,?,'confirmed','waitlist_promotion')").run(ref, head.member_id, b.session_id);
    db.prepare("DELETE FROM waitlist WHERE id=?").run(head.id);
    notifyMember(db, head.member_id, "waitlist_promotion", "You are in — " + ref, "A place freed up and you have been promoted from the waiting list. Your booking reference is " + ref + ".");
    promoted = shape(db, db.prepare("SELECT * FROM bookings WHERE id=?").get(Number(info.lastInsertRowid)));
  }
  return ok(res, { cancelled: true, reference: b.reference, promoted });
}
async function markAttendance(req, res, p) {
  const b = await readBody(req); const status = b.status === "attended" ? "attended" : b.status === "no_show" ? "no_show" : null;
  if (!status) return fail(res, 422, "VALIDATION", "status must be attended or no_show.");
  const db = getDb(); const info = db.prepare("UPDATE bookings SET status=?, updated_at=datetime('now') WHERE id=? AND status='confirmed'").run(status, idParam(p.id) || 0);
  if (!info.changes) return fail(res, 404, "NOT_FOUND", "Confirmed booking not found.");
  return ok(res, { updated: true, status });
}
async function joinWaitlist(req, res) {
  const b = await readBody(req);
  if (required(b, ["memberId", "sessionId"]).length) return fail(res, 422, "VALIDATION", "memberId and sessionId are required.");
  const db = getDb();
  const session = db.prepare("SELECT * FROM class_sessions WHERE id=? AND status='scheduled'").get(Number(b.sessionId));
  if (!session) return fail(res, 404, "NOT_FOUND", "Scheduled class session not found.");
  if (!db.prepare("SELECT id FROM members WHERE id=?").get(Number(b.memberId))) return fail(res, 404, "NOT_FOUND", "Member not found.");
  if (confirmedCount(db, session.id) < session.capacity) return fail(res, 409, "SPACES_AVAILABLE", "This class still has spaces — book directly instead of joining the waiting list.");
  try { db.prepare("INSERT INTO waitlist (member_id,session_id) VALUES (?,?)").run(Number(b.memberId), session.id); }
  catch { return fail(res, 409, "ALREADY_WAITLISTED", "This member is already on the waiting list for this class."); }
  const pos = db.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE session_id=?").get(session.id).n;
  notifyMember(db, Number(b.memberId), "waitlist", "Waiting list joined", "You are position " + pos + " on the waiting list. Promotion is automatic when a place frees up.");
  return ok(res, { waitlisted: true, position: pos }, 201);
}
function listWaitlist(req, res) {
  const db = getDb(); let sql = "SELECT w.*, m.full_name, m.email, cs.session_date, cs.start_time, ct.name AS class_name FROM waitlist w JOIN members m ON m.id=w.member_id JOIN class_sessions cs ON cs.id=w.session_id JOIN class_types ct ON ct.id=cs.class_type_id"; const args = [];
  if (req.query.sessionId) { sql += " WHERE w.session_id=?"; args.push(Number(req.query.sessionId)); }
  sql += " ORDER BY w.session_id, w.created_at, w.id";
  const rows = db.prepare(sql).all(...args); const perSession = {};
  return ok(res, { waitlist: rows.map((w) => { perSession[w.session_id] = (perSession[w.session_id] || 0) + 1; return { id: w.id, position: perSession[w.session_id], joinedAt: w.created_at, member: { id: w.member_id, fullName: w.full_name, email: w.email }, session: { id: w.session_id, className: w.class_name, date: w.session_date, startTime: w.start_time } }; }) });
}
function leaveWaitlist(req, res, p) { const info = getDb().prepare("DELETE FROM waitlist WHERE id=?").run(idParam(p.id) || 0); if (!info.changes) return fail(res, 404, "NOT_FOUND", "Waiting-list entry not found."); return ok(res, { removed: true }); }
module.exports = [
  ["POST", "/api/v1/bookings", requireAuth, createBooking],
  ["GET", "/api/v1/bookings", requireAuth, listBookings],
  ["GET", "/api/v1/bookings/:id", requireAuth, getBooking],
  ["PATCH", "/api/v1/bookings/:id/cancel", requireAuth, cancelBooking],
  ["PATCH", "/api/v1/bookings/:id/attendance", requireAuth, markAttendance],
  ["POST", "/api/v1/waitlist", requireAuth, joinWaitlist],
  ["GET", "/api/v1/waitlist", requireAuth, listWaitlist],
  ["DELETE", "/api/v1/waitlist/:id", requireAuth, leaveWaitlist],
];
