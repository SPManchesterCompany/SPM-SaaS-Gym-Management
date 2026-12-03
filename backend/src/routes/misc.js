"use strict";
// Dashboard, notifications, reports and settings.
const { getDb } = require("../db");
const { ok, fail, readBody, gbp } = require("../utils/respond");
const { requireAuth, requireRole } = require("../middleware/auth");
const { idParam, required } = require("../middleware/validate");

function dashboard(req, res) {
  const db = getDb();
  const members = db.prepare("SELECT COUNT(*) AS n FROM members WHERE status='active'").get().n;
  const activeMemberships = db.prepare("SELECT COUNT(*) AS n FROM memberships WHERE status='active'").get().n;
  const mrr = db.prepare("SELECT COALESCE(SUM(p.monthly_price_pence),0) AS s FROM memberships ms JOIN plans p ON p.id=ms.plan_id WHERE ms.status='active'").get().s;
  const today = db.prepare("SELECT cs.*, ct.name AS class_name, t.name AS trainer_name FROM class_sessions cs JOIN class_types ct ON ct.id=cs.class_type_id JOIN trainers t ON t.id=cs.trainer_id WHERE cs.session_date=date('now') AND cs.status='scheduled' ORDER BY cs.start_time").all();
  const { sessionShape } = require("./classes");
  const todayClasses = today.map((s) => sessionShape(db, s));
  const bookingsToday = todayClasses.reduce((a, s) => a + s.booked, 0);
  const capacityToday = todayClasses.reduce((a, s) => a + s.capacity, 0);
  const waitlistTotal = db.prepare("SELECT COUNT(*) AS n FROM waitlist").get().n;
  const revenue = db.prepare("SELECT COALESCE(SUM(amount_pence),0) AS s FROM payments WHERE status='paid'").get().s;
  return ok(res, { dashboard: { activeMembers: members, activeMemberships, monthlyRecurringGbp: gbp(mrr), revenueCollectedGbp: gbp(revenue), classesToday: todayClasses.length, bookingsToday, capacityToday, fillPctToday: capacityToday ? Math.round((bookingsToday / capacityToday) * 100) : 0, waitingListTotal: waitlistTotal, todayClasses } });
}
function listNotifications(req, res) {
  const db = getDb(); let sql = "SELECT n.*, m.full_name FROM notifications n LEFT JOIN members m ON m.id=n.member_id"; const args = [];
  if (req.query.audience) { sql += " WHERE n.audience=?"; args.push(req.query.audience); }
  sql += " ORDER BY n.id DESC LIMIT 100";
  const rows = db.prepare(sql).all(...args);
  return ok(res, { notifications: rows.map((n) => ({ id: n.id, audience: n.audience, member: n.member_id ? { id: n.member_id, fullName: n.full_name } : null, type: n.type, title: n.title, body: n.body, isRead: Boolean(n.is_read), createdAt: n.created_at })), unreadCount: rows.filter((r) => !r.is_read).length });
}
async function createNotification(req, res) {
  const b = await readBody(req); if (required(b, ["title", "body"]).length) return fail(res, 422, "VALIDATION", "title and body are required.");
  const db = getDb(); const audience = b.memberId ? "member" : "staff";
  const i = db.prepare("INSERT INTO notifications (audience,member_id,type,title,body) VALUES (?,?, 'announcement',?,?)").run(audience, b.memberId ? Number(b.memberId) : null, String(b.title), String(b.body));
  return ok(res, { notificationId: Number(i.lastInsertRowid) }, 201);
}
function markRead(req, res, p) { const info = getDb().prepare("UPDATE notifications SET is_read=1 WHERE id=?").run(idParam(p.id) || 0); if (!info.changes) return fail(res, 404, "NOT_FOUND", "Notification not found."); return ok(res, { updated: true }); }
function readAll(req, res) { getDb().prepare("UPDATE notifications SET is_read=1").run(); return ok(res, { updated: true }); }
function reports(req, res) {
  const db = getDb();
  const byClass = db.prepare("SELECT ct.name, COUNT(b.id) AS bookings, cs.capacity FROM bookings b JOIN class_sessions cs ON cs.id=b.session_id JOIN class_types ct ON ct.id=cs.class_type_id WHERE b.status IN ('confirmed','attended') GROUP BY ct.name ORDER BY bookings DESC").all();
  const byPlan = db.prepare("SELECT p.name, COUNT(ms.id) AS members, SUM(p.monthly_price_pence) AS mrr_pence FROM plans p LEFT JOIN memberships ms ON ms.plan_id=p.id AND ms.status='active' GROUP BY p.name").all();
  const fill = db.prepare("SELECT COUNT(*) AS sessions, COALESCE(SUM(cs.capacity),0) AS capacity FROM class_sessions cs WHERE cs.status='scheduled' AND cs.session_date>=date('now')").get();
  const booked = db.prepare("SELECT COUNT(*) AS n FROM bookings b JOIN class_sessions cs ON cs.id=b.session_id WHERE b.status IN ('confirmed','attended') AND cs.session_date>=date('now')").get().n;
  const promotions = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE source='waitlist_promotion'").get().n;
  const noShows = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status='no_show'").get().n;
  return ok(res, { reports: { upcomingSessions: fill.sessions, upcomingCapacity: fill.capacity, upcomingBooked: booked, fillPct: fill.capacity ? Math.round((booked / fill.capacity) * 100) : 0, waitlistPromotions: promotions, noShows, bookingsByClass: byClass, revenueByPlan: byPlan.map((r) => ({ plan: r.name, members: r.members, monthlyRecurringGbp: gbp(r.mrr_pence || 0) })) } });
}
function getSettings(req, res) { const rows = getDb().prepare("SELECT key,value FROM settings ORDER BY key").all(); const out = {}; rows.forEach((r) => { out[r.key] = r.value; }); return ok(res, { settings: out }); }
async function updateSettings(req, res) {
  const b = await readBody(req); const db = getDb(); const s = db.prepare("INSERT INTO settings (key,value,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')");
  Object.entries(b).forEach(([k, v]) => { if (typeof v === "string" || typeof v === "number") s.run(k, String(v)); });
  return getSettings(req, res);
}
module.exports = [
  ["GET", "/api/v1/dashboard", requireAuth, dashboard],
  ["GET", "/api/v1/notifications", requireAuth, listNotifications],
  ["POST", "/api/v1/notifications", requireAuth, requireRole("manager", "reception"), createNotification],
  ["PATCH", "/api/v1/notifications/:id/read", requireAuth, markRead],
  ["POST", "/api/v1/notifications/read-all", requireAuth, readAll],
  ["GET", "/api/v1/reports", requireAuth, reports],
  ["GET", "/api/v1/settings", requireAuth, getSettings],
  ["PUT", "/api/v1/settings", requireAuth, requireRole("manager"), updateSettings],
];
