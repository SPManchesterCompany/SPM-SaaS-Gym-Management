"use strict";
// Live verification for IronWorks Gym Management SaaS.
// Run against a fresh DB:  DB_PATH=/tmp/iw-verify.sqlite PORT=4199 node backend/src/server.js &
//                          BASE=http://localhost:4199 node tests/run-tests.js
const BASE = process.env.BASE || "http://localhost:4103";
let passed = 0, failed = 0;
function check(name, cond, detail) { if (cond) { passed++; console.log("PASS  " + name + (detail ? " — " + detail : "")); } else { failed++; console.log("FAIL  " + name + (detail ? " — " + detail : "")); } }
async function call(method, path, token, body) {
  const r = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  return { status: r.status, j };
}
(async () => {
  const d = new Date(); d.setDate(d.getDate() + 3); const date = d.toISOString().slice(0, 10);
  let r = await call("GET", "/health"); check("Health check", r.status === 200 && r.j.data.status === "healthy", JSON.stringify(r.j.data));
  r = await call("POST", "/api/v1/auth/login", null, { email: "manager@ironworksgym.co.uk", password: "Manage2026!" });
  check("Manager login", r.status === 200 && r.j.data.user.role === "manager"); const mgr = r.j.data.token;
  r = await call("POST", "/api/v1/auth/login", null, { email: "desk@ironworksgym.co.uk", password: "Desk2026!" });
  check("Reception login", r.status === 200 && r.j.data.user.role === "reception");
  r = await call("POST", "/api/v1/auth/login", null, { email: "dee@ironworksgym.co.uk", password: "Coach2026!" });
  check("Trainer login (role=trainer)", r.status === 200 && r.j.data.user.role === "trainer"); const coach = r.j.data.token;
  r = await call("POST", "/api/v1/auth/login", null, { email: "manager@ironworksgym.co.uk", password: "wrong" });
  check("Wrong password -> 401", r.status === 401, r.j.error && r.j.error.code);
  r = await call("GET", "/api/v1/members", null); check("No token -> 401", r.status === 401);
  r = await call("PUT", "/api/v1/settings", coach, { gym_name: "Nope" }); check("Trainer cannot save settings -> 403 FORBIDDEN", r.status === 403, r.j.error && r.j.error.code);

  // Test members
  const mk = async (name, email) => (await call("POST", "/api/v1/members", mgr, { fullName: name, email, phone: "07700 900000", goal: "Verification" })).j.data.member;
  const A = await mk("Verify Alpha", "verify.alpha@example.co.uk");
  const B = await mk("Verify Bravo", "verify.bravo@example.co.uk");
  const C = await mk("Verify Charlie", "verify.charlie@example.co.uk");
  check("3 test members created", A.id && B.id && C.id, "ids " + A.id + "," + B.id + "," + C.id);

  // Small-capacity session (capacity 2) in 3 days at 20:30
  r = await call("POST", "/api/v1/sessions", mgr, { classTypeId: 5, trainerId: 2, date, startTime: "20:30", studio: "Engine Room", capacity: 2 });
  check("Create capacity-2 session", r.status === 201, r.j.data && r.j.data.session.className + " cap " + (r.j.data.session && r.j.data.session.capacity));
  const sid = r.j.data.session.id;

  // Book last places
  r = await call("POST", "/api/v1/bookings", mgr, { memberId: A.id, sessionId: sid });
  check("Book member A", r.status === 201 && /^IW-[0-9A-F]{6}$/.test(r.j.data.booking.reference), r.j.data.booking.reference); const bookingA = r.j.data.booking;
  r = await call("POST", "/api/v1/bookings", mgr, { memberId: B.id, sessionId: sid });
  check("Book member B (last place)", r.status === 201 && /^IW-/.test(r.j.data.booking.reference), r.j.data.booking.reference);
  r = await call("GET", "/api/v1/sessions/" + sid, mgr);
  check("Session now full (0 spaces)", r.j.data.session.spacesLeft === 0 && r.j.data.session.booked === 2, "booked " + r.j.data.session.booked + "/" + r.j.data.session.capacity);
  r = await call("POST", "/api/v1/bookings", mgr, { memberId: C.id, sessionId: sid });
  check("Next booking -> 409 CLASS_FULL", r.status === 409 && r.j.error.code === "CLASS_FULL", r.status + " " + (r.j.error && r.j.error.code));
  r = await call("POST", "/api/v1/bookings", mgr, { memberId: A.id, sessionId: sid });
  check("Duplicate booking -> 409 ALREADY_BOOKED", r.status === 409 && r.j.error.code === "ALREADY_BOOKED", r.j.error && r.j.error.code);
  r = await call("POST", "/api/v1/waitlist", mgr, { memberId: C.id, sessionId: sid });
  check("Member C joins waitlist at position 1", r.status === 201 && r.j.data.position === 1, "position " + r.j.data.position);

  // Cancel A -> C auto-promoted with notification
  r = await call("PATCH", "/api/v1/bookings/" + bookingA.id + "/cancel", mgr);
  check("Cancel A -> waitlist head auto-promoted", r.status === 200 && r.j.data.promoted && /^IW-/.test(r.j.data.promoted.reference) && r.j.data.promoted.source === "waitlist_promotion", "promoted ref " + (r.j.data.promoted && r.j.data.promoted.reference));
  const promotedRef = r.j.data.promoted && r.j.data.promoted.reference;
  r = await call("GET", "/api/v1/sessions/" + sid, mgr);
  check("Session full again after promotion, waitlist empty", r.j.data.session.booked === 2 && r.j.data.session.waitlistCount === 0, "booked " + r.j.data.session.booked + ", waitlist " + r.j.data.session.waitlistCount);
  r = await call("GET", "/api/v1/notifications?audience=member", mgr);
  const promo = r.j.data.notifications.find((n) => n.member && n.member.id === C.id && n.type === "waitlist_promotion");
  check("Promotion notification written for member C", Boolean(promo), promo ? promo.title : "none");

  // Membership switch closes previous plan
  r = await call("POST", "/api/v1/memberships", mgr, { memberId: A.id, planId: 1 });
  check("Member A joins Off-Peak (£29)", r.status === 201 && r.j.data.payment.amountGbp === "£29", r.j.data.payment.amountGbp);
  r = await call("POST", "/api/v1/memberships", mgr, { memberId: A.id, planId: 2 });
  check("Member A switches to All Access — previous closed", r.status === 201 && r.j.data.membership.previousClosed === 1, "previousClosed=" + r.j.data.membership.previousClosed);
  r = await call("GET", "/api/v1/memberships?memberId=" + A.id, mgr);
  const active = r.j.data.memberships.filter((m) => m.status === "active"); const ended = r.j.data.memberships.filter((m) => m.status === "ended");
  check("Exactly 1 active + 1 ended membership for A", active.length === 1 && active[0].plan.name === "All Access" && ended.length === 1 && ended[0].plan.name === "Off-Peak", "active=" + active.map((m) => m.plan.name) + " ended=" + ended.map((m) => m.plan.name));
  r = await call("GET", "/api/v1/payments?memberId=" + A.id, mgr);
  check("Both switch payments recorded (£71 total)", r.j.data.payments.length === 2 && r.j.data.totalPaidGbp === "£71", r.j.data.totalPaidGbp);

  // Trainer double-schedule clash (Sprint Intervals = 30 min at 20:30; overlap at 20:45)
  r = await call("POST", "/api/v1/sessions", mgr, { classTypeId: 1, trainerId: 2, date, startTime: "20:45", studio: "Platform Zone" });
  check("Trainer double-scheduled -> 409 TRAINER_CLASH", r.status === 409 && r.j.error.code === "TRAINER_CLASH", r.status + " " + (r.j.error && r.j.error.code) + " — " + (r.j.error && r.j.error.message));
  r = await call("POST", "/api/v1/sessions", mgr, { classTypeId: 1, trainerId: 1, date, startTime: "20:45", studio: "Platform Zone" });
  check("Same slot with a free trainer succeeds", r.status === 201, r.j.data.session && r.j.data.session.trainerName);

  // Progress totals computed
  r = await call("POST", "/api/v1/members/" + A.id + "/workouts", mgr, { exercise: "Deadlift", sets: 5, reps: 5, loadKg: 100, durationMinutes: 50, calories: 400 });
  check("Log workout 5x5 @100kg", r.status === 201 && r.j.data.progress.totalVolumeKg === 2500, "volume " + r.j.data.progress.totalVolumeKg + " kg");
  r = await call("POST", "/api/v1/members/" + A.id + "/workouts", mgr, { exercise: "Back Squat", sets: 4, reps: 5, loadKg: 80, durationMinutes: 40, calories: 320 });
  check("Log workout 4x5 @80kg", r.status === 201);
  r = await call("GET", "/api/v1/members/" + A.id + "/progress", mgr);
  const p = r.j.data.progress;
  check("Progress totals computed (2 sessions, 4100 kg, 90 min, 720 kcal)", p.totalSessions === 2 && p.totalVolumeKg === 4100 && p.totalMinutes === 90 && p.totalCalories === 720, JSON.stringify({ sessions: p.totalSessions, volumeKg: p.totalVolumeKg, minutes: p.totalMinutes, calories: p.totalCalories }));
  check("Best lifts computed", p.bestLifts.length === 2 && p.bestLifts[0].exercise === "Deadlift" && p.bestLifts[0].bestLoadKg === 100, JSON.stringify(p.bestLifts));

  // Dashboard + reports sanity
  r = await call("GET", "/api/v1/dashboard", mgr); check("Dashboard aggregates", r.status === 200 && r.j.data.dashboard.activeMembers >= 11, "members " + r.j.data.dashboard.activeMembers + ", MRR " + r.j.data.dashboard.monthlyRecurringGbp);
  r = await call("GET", "/api/v1/reports", mgr); check("Reports aggregates", r.status === 200 && r.j.data.reports.waitlistPromotions >= 1, "promotions " + r.j.data.reports.waitlistPromotions);
  console.log("\nRESULT: " + passed + " passed, " + failed + " failed · promoted booking reference: " + promotedRef);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
