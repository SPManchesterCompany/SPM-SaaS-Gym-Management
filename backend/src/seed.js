"use strict";
// Seeds staff, trainers, class types, plans, members, memberships, payments,
// a rolling 14-day programme, bookings, a waitlist, workouts and notifications.
// Idempotent: only fills empty tables. Usage: node src/seed.js
const { getDb } = require("./db");
const { CLASS_TYPES, TRAINERS, WEEKLY, PLANS, MEMBERS, WORKOUTS, SETTINGS } = require("./seed-data");
const { hashPassword, bookingReference } = require("./utils/tokens");

function seed(database) {
  const db = database || getDb();
  const count = (t) => db.prepare("SELECT COUNT(*) AS n FROM " + t).get().n;
  if (count("trainers") === 0) { const s = db.prepare("INSERT INTO trainers (name,title,specialism,bio,years_experience,rating,certifications) VALUES (?,?,?,?,?,?,?)"); TRAINERS.forEach((t) => s.run(...t)); }
  if (count("class_types") === 0) { const s = db.prepare("INSERT INTO class_types (name,category,description,duration_minutes,intensity,calories_estimate,default_capacity,popular) VALUES (?,?,?,?,?,?,?,?)"); CLASS_TYPES.forEach((t) => s.run(...t)); }
  if (count("plans") === 0) { const s = db.prepare("INSERT INTO plans (name,monthly_price_pence,description,benefits,popular) VALUES (?,?,?,?,?)"); PLANS.forEach((p) => s.run(...p)); }
  if (count("settings") === 0) { const s = db.prepare("INSERT INTO settings (key,value) VALUES (?,?)"); SETTINGS.forEach(([k, v]) => s.run(k, v)); }
  if (count("staff_users") === 0) {
    const trainerId = {}; db.prepare("SELECT id,name FROM trainers").all().forEach((t) => { trainerId[t.name] = t.id; });
    const s = db.prepare("INSERT INTO staff_users (full_name,email,password_hash,role,trainer_id) VALUES (?,?,?,?,?)");
    s.run("Sarah Mitchell", "manager@ironworksgym.co.uk", hashPassword("Manage2026!"), "manager", null);
    s.run("Front Desk Team", "desk@ironworksgym.co.uk", hashPassword("Desk2026!"), "reception", null);
    s.run("Dee Okafor", "dee@ironworksgym.co.uk", hashPassword("Coach2026!"), "trainer", trainerId["Dee Okafor"] || null);
  }
  if (count("members") === 0) {
    const planId = {}; db.prepare("SELECT id,name FROM plans").all().forEach((p) => { planId[p.name] = p.id; });
    const planPrice = {}; db.prepare("SELECT id,monthly_price_pence FROM plans").all().forEach((p) => { planPrice[p.id] = p.monthly_price_pence; });
    const ms = db.prepare("INSERT INTO members (full_name,email,phone,date_of_birth,goal) VALUES (?,?,?,?,?)");
    const mem = db.prepare("INSERT INTO memberships (member_id,plan_id,status,started_at) VALUES (?,?, 'active', date('now','-23 days'))");
    const pay = db.prepare("INSERT INTO payments (membership_id,member_id,amount_pence,method,status,note) VALUES (?,?,?,'card','paid','Monthly membership payment')");
    MEMBERS.forEach(([name, email, phone, dob, goal, planName]) => {
      const info = ms.run(name, email, phone, dob, goal); const mid = Number(info.lastInsertRowid);
      const m = mem.run(mid, planId[planName]); pay.run(Number(m.lastInsertRowid), mid, planPrice[planId[planName]]);
    });
  }
  // Rolling 14-day programme from the weekly template.
  if (count("class_sessions") === 0) {
    const ct = {}; db.prepare("SELECT id,name,default_capacity FROM class_types").all().forEach((c) => { ct[c.name] = c; });
    const tr = {}; db.prepare("SELECT id,name FROM trainers").all().forEach((t) => { tr[t.name] = t.id; });
    const ins = db.prepare("INSERT INTO class_sessions (class_type_id,trainer_id,session_date,start_time,studio,capacity) VALUES (?,?,?,?,?,?)");
    for (let offset = 0; offset < 14; offset++) {
      const d = new Date(); d.setDate(d.getDate() + offset);
      const iso = d.toISOString().slice(0, 10); const dow = d.getUTCDay();
      WEEKLY.filter((w) => w[0] === dow).forEach(([, time, name, trainer, studio]) => { if (ct[name]) ins.run(ct[name].id, tr[trainer], iso, time, studio, ct[name].default_capacity); });
    }
  }
  // Seed bookings on the next Olympic Lifting session (capacity 6): fill 5, waitlist 1.
  if (count("bookings") === 0) {
    const session = db.prepare("SELECT cs.id FROM class_sessions cs JOIN class_types ct ON ct.id=cs.class_type_id WHERE ct.name='Olympic Lifting' AND cs.session_date >= date('now') ORDER BY cs.session_date, cs.start_time LIMIT 1").get();
    const members = db.prepare("SELECT id FROM members ORDER BY id LIMIT 6").all();
    if (session && members.length >= 6) {
      const b = db.prepare("INSERT INTO bookings (reference,member_id,session_id,status,source) VALUES (?,?,?,'confirmed','desk')");
      for (let i = 0; i < 5; i++) b.run(bookingReference(), members[i].id, session.id);
      db.prepare("INSERT INTO waitlist (member_id,session_id) VALUES (?,?)").run(members[5].id, session.id);
    }
    const n = db.prepare("INSERT INTO notifications (audience,member_id,type,title,body) VALUES ('member',?,?,?,?)");
    n.run(members[0].id, "booking", "Booking confirmed", "Your place is confirmed. Show your IW- booking reference at reception.");
    const ns = db.prepare("INSERT INTO notifications (audience,type,title,body) VALUES ('staff',?,?,?)");
    ns.run("operations", "Olympic Lifting is nearly full", "5 of 6 places booked on the next session, with 1 member on the waiting list.");
    ns.run("membership", "8 active memberships", "Monthly recurring revenue is tracking from 3 plans across 8 members.");
  }
  if (count("workouts") === 0) {
    const byEmail = {}; db.prepare("SELECT id,email FROM members").all().forEach((m) => { byEmail[m.email] = m.id; });
    const s = db.prepare("INSERT INTO workouts (member_id,workout_date,exercise,sets,reps,load_kg,duration_minutes,calories) VALUES (?, date('now',?), ?,?,?,?,?,?)");
    WORKOUTS.forEach(([email, ex, sets, reps, load, dur, cal, daysAgo]) => { if (byEmail[email]) s.run(byEmail[email], "-" + daysAgo + " days", ex, sets, reps, load, dur, cal); });
  }
  return { staff: count("staff_users"), members: count("members"), trainers: count("trainers"), classTypes: count("class_types"), sessions: count("class_sessions"), bookings: count("bookings"), plans: count("plans") };
}
if (require.main === module) console.log("Seed complete:", JSON.stringify(seed()));
module.exports = { seed };
