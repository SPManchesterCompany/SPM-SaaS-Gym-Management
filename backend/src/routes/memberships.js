"use strict";
// Plans, memberships (switch closes the previous plan) and payments.
const { getDb } = require("../db");
const { ok, fail, readBody, gbp } = require("../utils/respond");
const { requireAuth, requireRole } = require("../middleware/auth");
const { idParam, required } = require("../middleware/validate");
function planShape(p) { return { id: p.id, name: p.name, monthlyPricePence: p.monthly_price_pence, monthlyPriceGbp: gbp(p.monthly_price_pence), description: p.description, benefits: String(p.benefits || "").split("|").filter(Boolean), popular: Boolean(p.popular), activeMembers: 0 }; }
function listPlans(req, res) { const db = getDb(); const rows = db.prepare("SELECT * FROM plans WHERE active=1 ORDER BY monthly_price_pence").all(); return ok(res, { plans: rows.map((p) => { const s = planShape(p); s.activeMembers = db.prepare("SELECT COUNT(*) AS n FROM memberships WHERE plan_id=? AND status='active'").get(p.id).n; return s; }) }); }
function listMemberships(req, res) {
  const db = getDb(); let sql = "SELECT ms.*, m.full_name, m.email, p.name AS plan_name, p.monthly_price_pence FROM memberships ms JOIN members m ON m.id=ms.member_id JOIN plans p ON p.id=ms.plan_id"; const args = [];
  if (req.query.memberId) { sql += " WHERE ms.member_id=?"; args.push(Number(req.query.memberId)); }
  sql += " ORDER BY ms.id DESC LIMIT 200";
  return ok(res, { memberships: db.prepare(sql).all(...args).map((r) => ({ id: r.id, member: { id: r.member_id, fullName: r.full_name, email: r.email }, plan: { id: r.plan_id, name: r.plan_name, monthlyPriceGbp: gbp(r.monthly_price_pence) }, status: r.status, startedAt: r.started_at, endedAt: r.ended_at })) });
}
async function assign(req, res) {
  const b = await readBody(req);
  if (required(b, ["memberId", "planId"]).length) return fail(res, 422, "VALIDATION", "memberId and planId are required.");
  const db = getDb();
  const member = db.prepare("SELECT * FROM members WHERE id=?").get(Number(b.memberId));
  const plan = db.prepare("SELECT * FROM plans WHERE id=? AND active=1").get(Number(b.planId));
  if (!member || !plan) return fail(res, 404, "NOT_FOUND", "Member or plan not found.");
  // Switch rule: any currently active membership is closed first.
  const closed = db.prepare("UPDATE memberships SET status='ended', ended_at=date('now') WHERE member_id=? AND status='active'").run(member.id);
  const info = db.prepare("INSERT INTO memberships (member_id,plan_id,status,started_at) VALUES (?,?,'active',date('now'))").run(member.id, plan.id);
  const mid = Number(info.lastInsertRowid);
  const pay = db.prepare("INSERT INTO payments (membership_id,member_id,amount_pence,method,status,note) VALUES (?,?,?,?,'paid',?)").run(mid, member.id, plan.monthly_price_pence, String(b.method || "card"), (closed.changes ? "Plan switch to " : "Joined plan ") + plan.name);
  db.prepare("INSERT INTO notifications (audience,member_id,type,title,body) VALUES ('member',?,'membership',?,?)").run(member.id, "Membership active — " + plan.name, "Your " + plan.name + " membership (" + gbp(plan.monthly_price_pence) + "/month) is now active. Cancel anytime, no contract.");
  return ok(res, { membership: { id: mid, memberId: member.id, planId: plan.id, planName: plan.name, status: "active", previousClosed: closed.changes }, payment: { id: Number(pay.lastInsertRowid), amountPence: plan.monthly_price_pence, amountGbp: gbp(plan.monthly_price_pence), status: "paid" } }, 201);
}
async function cancel(req, res, p) {
  const db = getDb(); const info = db.prepare("UPDATE memberships SET status='cancelled', ended_at=date('now') WHERE id=? AND status='active'").run(idParam(p.id) || 0);
  if (!info.changes) return fail(res, 404, "NOT_FOUND", "Active membership not found.");
  return ok(res, { cancelled: true });
}
function listPayments(req, res) {
  const db = getDb(); let sql = "SELECT pay.*, m.full_name FROM payments pay JOIN members m ON m.id=pay.member_id"; const args = [];
  if (req.query.memberId) { sql += " WHERE pay.member_id=?"; args.push(Number(req.query.memberId)); }
  sql += " ORDER BY pay.id DESC LIMIT 200";
  const rows = db.prepare(sql).all(...args);
  const total = rows.filter((r) => r.status === "paid").reduce((a, r) => a + r.amount_pence, 0);
  return ok(res, { payments: rows.map((r) => ({ id: r.id, member: { id: r.member_id, fullName: r.full_name }, membershipId: r.membership_id, amountPence: r.amount_pence, amountGbp: gbp(r.amount_pence), method: r.method, status: r.status, paidAt: r.paid_at, note: r.note })), totalPaidGbp: gbp(total) });
}
async function recordPayment(req, res) {
  const b = await readBody(req);
  if (required(b, ["memberId", "amountPence"]).length) return fail(res, 422, "VALIDATION", "memberId and amountPence are required.");
  const db = getDb(); if (!db.prepare("SELECT id FROM members WHERE id=?").get(Number(b.memberId))) return fail(res, 404, "NOT_FOUND", "Member not found.");
  const i = db.prepare("INSERT INTO payments (membership_id,member_id,amount_pence,method,status,note) VALUES (?,?,?,?, 'paid',?)").run(b.membershipId ? Number(b.membershipId) : null, Number(b.memberId), Number(b.amountPence), String(b.method || "card"), String(b.note || "Payment recorded at desk"));
  return ok(res, { payment: { id: Number(i.lastInsertRowid), amountGbp: gbp(Number(b.amountPence)), status: "paid" } }, 201);
}
async function refund(req, res, p) { const info = getDb().prepare("UPDATE payments SET status='refunded' WHERE id=? AND status='paid'").run(idParam(p.id) || 0); if (!info.changes) return fail(res, 404, "NOT_FOUND", "Paid payment not found."); return ok(res, { refunded: true }); }
module.exports = [
  ["GET", "/api/v1/plans", requireAuth, listPlans],
  ["GET", "/api/v1/memberships", requireAuth, listMemberships],
  ["POST", "/api/v1/memberships", requireAuth, requireRole("manager", "reception"), assign],
  ["PATCH", "/api/v1/memberships/:id/cancel", requireAuth, requireRole("manager", "reception"), cancel],
  ["GET", "/api/v1/payments", requireAuth, listPayments],
  ["POST", "/api/v1/payments", requireAuth, requireRole("manager", "reception"), recordPayment],
  ["PATCH", "/api/v1/payments/:id/refund", requireAuth, requireRole("manager"), refund],
];
