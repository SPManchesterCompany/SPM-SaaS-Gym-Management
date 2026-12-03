"use strict";
// IronWorks Gym Management — dashboard SPA. Every view loads live data via fetch.
const API = "/api/v1";
let token = localStorage.getItem("iw_token") || "";
let user = null;
const VIEWS = [
  ["dashboard", "Dashboard"], ["programme", "Class Programme"], ["class-detail", "Class Detail & Bookings"],
  ["new-class", "New Class"], ["members", "Members"], ["member-record", "Member Record"],
  ["memberships", "Memberships & Payments"], ["trainers", "Trainers & Schedules"], ["progress", "Member Progress"],
  ["waitlist", "Waiting Lists"], ["bookings", "Bookings Overview"], ["notifications", "Notifications"],
  ["reports", "Reports"], ["settings", "Settings"],
];
const $ = (s) => document.querySelector(s);
function flash(msg) { $("#flash").textContent = msg; setTimeout(() => { $("#flash").textContent = ""; }, 4000); }
async function api(path, opts = {}) {
  const r = await fetch(API + path, { ...opts, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error((j.error && j.error.message) || "Request failed (" + r.status + ")");
  return j.data;
}
const post = (p, body) => api(p, { method: "POST", body: JSON.stringify(body || {}) });
const patch = (p, body) => api(p, { method: "PATCH", body: JSON.stringify(body || {}) });
const put = (p, body) => api(p, { method: "PUT", body: JSON.stringify(body || {}) });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let state = { sessionId: null, memberId: null };

function nav(active) {
  $("#nav").innerHTML = VIEWS.map(([id, label]) => `<button data-view="${id}" class="${id === active ? "active" : ""}">${label}</button>`).join("");
  document.querySelectorAll("#nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
}
async function show(view, arg) {
  if (arg && arg.sessionId) state.sessionId = arg.sessionId;
  if (arg && arg.memberId) state.memberId = arg.memberId;
  nav(view === "login" ? "" : view);
  $("#view-title").textContent = (VIEWS.find(([i]) => i === view) || ["", view])[1];
  const c = $("#content"); c.innerHTML = "<p class='muted'>Loading…</p>";
  try { await VIEWS_FN[view](c); } catch (e) { c.innerHTML = `<div class="card"><p class="error">${esc(e.message)}</p></div>`; }
}
function table(headers, rows) { return `<div class="card"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`; }

const VIEWS_FN = {
  async dashboard(c) {
    const { dashboard: d } = await api("/dashboard");
    c.innerHTML = `<div class="grid cols4">
      ${[["Active members", d.activeMembers], ["Active memberships", d.activeMemberships], ["Monthly recurring", d.monthlyRecurringGbp], ["Collected revenue", d.revenueCollectedGbp], ["Classes today", d.classesToday], ["Bookings today", d.bookingsToday + " / " + d.capacityToday], ["Fill today", d.fillPctToday + "%"], ["On waiting lists", d.waitingListTotal]].map(([l, v]) => `<div class="card"><div class="kpi">${esc(v)}</div><div class="kpi-label">${l}</div></div>`).join("")}
      </div><h3>Today's classes</h3>` + table(["Time", "Class", "Trainer", "Booked", "Fill", ""], d.todayClasses.map((s) => `<tr><td>${s.startTime}</td><td>${esc(s.className)}</td><td>${esc(s.trainerName)}</td><td>${s.booked}/${s.capacity}</td><td><div class="bar"><i style="width:${s.fillPct}%"></i></div></td><td><a class="link" onclick="goSession(${s.id})">Open</a></td></tr>`).join(""));
  },
  async programme(c) {
    const { sessions } = await api("/sessions");
    c.innerHTML = table(["Date", "Time", "Class", "Category", "Trainer", "Studio", "Booked", "Spaces", "Waitlist", ""], sessions.map((s) => `<tr><td>${s.date}</td><td>${s.startTime}</td><td>${esc(s.className)}</td><td><span class="badge">${esc(s.category)}</span></td><td>${esc(s.trainerName)}</td><td>${esc(s.studio)}</td><td>${s.booked}/${s.capacity}</td><td>${s.spacesLeft === 0 ? '<span class="badge full">Full</span>' : s.spacesLeft}</td><td>${s.waitlistCount}</td><td><a class="link" onclick="goSession(${s.id})">Open</a></td></tr>`).join(""));
  },
  async "class-detail"(c) {
    const { sessions } = await api("/sessions");
    const id = state.sessionId || (sessions[0] && sessions[0].id);
    if (!id) { c.innerHTML = "<div class='card'>No sessions scheduled.</div>"; return; }
    const { session: s, bookings, waitlist } = await api("/sessions/" + id);
    const { members } = await api("/members");
    c.innerHTML = `<div class="card"><h2>${esc(s.className)} — ${s.date} ${s.startTime}</h2><p class="muted">${esc(s.trainerName)} · ${esc(s.studio)} · ${s.durationMinutes} min · ${esc(s.intensity)}</p>
      <p>Booked <strong>${s.booked}/${s.capacity}</strong> · Spaces left <strong>${s.spacesLeft}</strong> · Waiting list <strong>${s.waitlistCount}</strong></p><div class="bar"><i style="width:${s.fillPct}%"></i></div>
      <h3>Book a member in</h3><form id="book-form" class="row"><select id="book-member">${members.map((m) => `<option value="${m.id}">${esc(m.fullName)}</option>`).join("")}</select><button class="btn primary">Book place</button><button class="btn" id="wait-btn" type="button">Join waiting list</button></form></div>
      <h3>Bookings</h3>` + table(["Reference", "Member", "Status", "Source", ""], bookings.map((b) => `<tr><td>${b.reference}</td><td>${esc(b.member.fullName)}</td><td><span class="badge">${b.status}</span></td><td>${b.source}</td><td>${b.status === "confirmed" ? `<button class="btn danger" onclick="cancelBooking(${b.id})">Cancel</button>` : ""}</td></tr>`).join("")) +
      `<h3>Waiting list</h3>` + table(["Position", "Member", "Joined"], waitlist.map((w) => `<tr><td>#${w.position}</td><td>${esc(w.member.fullName)}</td><td>${esc(w.joinedAt)}</td></tr>`).join(""));
    $("#book-form").addEventListener("submit", async (e) => { e.preventDefault(); try { const r = await post("/bookings", { memberId: Number($("#book-member").value), sessionId: id }); flash("Booked — " + r.booking.reference); show("class-detail"); } catch (err) { flash(err.message); } });
    $("#wait-btn").addEventListener("click", async () => { try { const r = await post("/waitlist", { memberId: Number($("#book-member").value), sessionId: id }); flash("Waitlisted at position " + r.position); show("class-detail"); } catch (err) { flash(err.message); } });
  },
  async "new-class"(c) {
    const [{ classTypes }, { trainers }] = await Promise.all([api("/class-types"), api("/trainers")]);
    c.innerHTML = `<form id="nc" class="card form"><h3>Schedule a new class session</h3>
      <label>Class type<select id="nc-type">${classTypes.map((t) => `<option value="${t.id}">${esc(t.name)} (${t.durationMinutes} min, cap ${t.defaultCapacity})</option>`).join("")}</select></label>
      <label>Trainer<select id="nc-trainer">${trainers.map((t) => `<option value="${t.id}">${esc(t.name)} — ${esc(t.specialism)}</option>`).join("")}</select></label>
      <label>Date<input id="nc-date" type="date" required></label><label>Start time<input id="nc-time" type="time" required></label>
      <label>Studio<input id="nc-studio" value="Main Floor"></label><label>Capacity (optional)<input id="nc-cap" type="number" min="1" placeholder="Class default"></label>
      <button class="btn primary">Schedule class</button><p class="muted small">Trainer clashes are refused by the API with 409 TRAINER_CLASH.</p></form>
      <h3>Class types</h3>` + table(["Name", "Category", "Duration", "Intensity", "Default capacity"], classTypes.map((t) => `<tr><td>${esc(t.name)}</td><td>${esc(t.category)}</td><td>${t.durationMinutes} min</td><td>${esc(t.intensity)}</td><td>${t.defaultCapacity}</td></tr>`).join(""));
    $("#nc").addEventListener("submit", async (e) => { e.preventDefault(); try { const cap = $("#nc-cap").value; const r = await post("/sessions", { classTypeId: Number($("#nc-type").value), trainerId: Number($("#nc-trainer").value), date: $("#nc-date").value, startTime: $("#nc-time").value, studio: $("#nc-studio").value, ...(cap ? { capacity: Number(cap) } : {}) }); flash("Scheduled " + r.session.className); state.sessionId = r.session.id; show("class-detail"); } catch (err) { flash(err.message); } });
  },
  async members(c) {
    const { members } = await api("/members");
    c.innerHTML = `<form id="nm" class="card form"><h3>Add member</h3><label>Full name<input id="nm-name" required></label><label>Email<input id="nm-email" type="email" required></label><label>Phone<input id="nm-phone"></label><label>Goal<input id="nm-goal"></label><button class="btn primary">Add member</button></form><h3>All members</h3>` +
      table(["Name", "Email", "Plan", "Upcoming", "Status", ""], members.map((m) => `<tr><td>${esc(m.fullName)}</td><td>${esc(m.email)}</td><td>${m.activeMembership ? esc(m.activeMembership.planName) + " · " + m.activeMembership.monthlyPriceGbp + "/mo" : "—"}</td><td>${m.upcomingBookings}</td><td><span class="badge">${m.status}</span></td><td><a class="link" onclick="goMember(${m.id})">Record</a></td></tr>`).join(""));
    $("#nm").addEventListener("submit", async (e) => { e.preventDefault(); try { await post("/members", { fullName: $("#nm-name").value, email: $("#nm-email").value, phone: $("#nm-phone").value, goal: $("#nm-goal").value }); flash("Member added"); show("members"); } catch (err) { flash(err.message); } });
  },
  async "member-record"(c) {
    const { members } = await api("/members");
    const id = state.memberId || (members[0] && members[0].id);
    if (!id) { c.innerHTML = "<div class='card'>No members yet.</div>"; return; }
    const [{ member }, { bookings }, { progress, workouts }] = await Promise.all([api("/members/" + id), api("/members/" + id + "/bookings"), api("/members/" + id + "/progress")]);
    c.innerHTML = `<div class="card"><h2>${esc(member.fullName)}</h2><p class="muted">${esc(member.email)} · ${esc(member.phone)} · Joined ${member.joinedAt} · Goal: ${esc(member.goal || "—")}</p><p>Plan: <strong>${member.activeMembership ? esc(member.activeMembership.planName) + " (" + member.activeMembership.monthlyPriceGbp + "/month)" : "No active plan"}</strong> · Status <span class="badge">${member.status}</span></p>
      <div class="grid cols4"><div class="card"><div class="kpi">${progress.totalSessions}</div><div class="kpi-label">Workouts</div></div><div class="card"><div class="kpi">${progress.totalVolumeKg.toLocaleString()} kg</div><div class="kpi-label">Volume lifted</div></div><div class="card"><div class="kpi">${progress.totalMinutes}</div><div class="kpi-label">Minutes</div></div><div class="card"><div class="kpi">${progress.classBookings}</div><div class="kpi-label">Class bookings</div></div></div></div>
      <h3>Bookings</h3>` + table(["Reference", "Status", "Source"], bookings.map((b) => `<tr><td>${b.reference}</td><td>${b.status}</td><td>${b.source}</td></tr>`).join("")) +
      `<h3>Recent workouts</h3>` + table(["Date", "Exercise", "Sets × Reps", "Load", "Volume"], workouts.slice(0, 8).map((w) => `<tr><td>${w.date}</td><td>${esc(w.exercise)}</td><td>${w.sets} × ${w.reps}</td><td>${w.loadKg} kg</td><td>${w.volumeKg.toLocaleString()} kg</td></tr>`).join(""));
  },
  async memberships(c) {
    const [{ plans }, { memberships }, { payments, totalPaidGbp }] = await Promise.all([api("/plans"), api("/memberships"), api("/payments")]);
    const { members } = await api("/members");
    c.innerHTML = `<div class="grid cols3">${plans.map((p) => `<div class="card"><h3>${esc(p.name)} ${p.popular ? '<span class="badge">Most popular</span>' : ""}</h3><div class="kpi">${p.monthlyPriceGbp}<small>/month</small></div><p class="muted">${esc(p.description)}</p><p>${p.activeMembers} active members</p><ul>${p.benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`).join("")}</div>
      <form id="assign" class="card form"><h3>Join / switch a member's plan</h3><label>Member<select id="as-member">${members.map((m) => `<option value="${m.id}">${esc(m.fullName)}</option>`).join("")}</select></label><label>Plan<select id="as-plan">${plans.map((p) => `<option value="${p.id}">${esc(p.name)} — ${p.monthlyPriceGbp}/mo</option>`).join("")}</select></label><button class="btn primary">Activate plan</button><p class="muted small">Switching closes the member's previous plan automatically and records the payment.</p></form>
      <h3>Memberships</h3>` + table(["Member", "Plan", "Status", "Started", "Ended", ""], memberships.map((m) => `<tr><td>${esc(m.member.fullName)}</td><td>${esc(m.plan.name)}</td><td><span class="badge">${m.status}</span></td><td>${m.startedAt}</td><td>${m.endedAt || "—"}</td><td>${m.status === "active" ? `<button class="btn danger" onclick="cancelMembership(${m.id})">Cancel</button>` : ""}</td></tr>`).join("")) +
      `<h3>Payments — collected ${totalPaidGbp}</h3>` + table(["Member", "Amount", "Method", "Status", "Note"], payments.map((p) => `<tr><td>${esc(p.member.fullName)}</td><td>${p.amountGbp}</td><td>${p.method}</td><td><span class="badge">${p.status}</span></td><td>${esc(p.note)}</td></tr>`).join(""));
    $("#assign").addEventListener("submit", async (e) => { e.preventDefault(); try { const r = await post("/memberships", { memberId: Number($("#as-member").value), planId: Number($("#as-plan").value) }); flash("Plan active — payment " + r.payment.amountGbp + (r.membership.previousClosed ? " (previous plan closed)" : "")); show("memberships"); } catch (err) { flash(err.message); } });
  },
  async trainers(c) {
    const { trainers } = await api("/trainers");
    c.innerHTML = `<div class="grid cols2">${(await Promise.all(trainers.map(async (t) => { const d = await api("/trainers/" + t.id); return { t, schedule: d.schedule }; }))).map(({ t, schedule }) => `<div class="card"><h3>${esc(t.name)} — ${esc(t.title)}</h3><p class="muted">${esc(t.specialism)} · ${t.yearsExperience} yrs · ★ ${t.rating} · ${t.classesThisWeek} classes this week</p><p>${esc(t.bio)}</p><p class="small muted">${esc(t.certifications)}</p><h4>Schedule</h4>${schedule.slice(0, 5).map((s) => `<p>${s.date} ${s.startTime} — ${esc(s.className)} (${esc(s.studio)})</p>`).join("") || "<p class='muted'>No upcoming sessions.</p>"}</div>`).join("")}</div>`;
  },
  async progress(c) {
    const [{ progress }, { members }] = await Promise.all([api("/progress"), api("/members")]);
    const name = (id) => (members.find((m) => m.id === id) || {}).fullName || ("Member #" + id);
    c.innerHTML = table(["Member", "Workouts", "This week", "Weekly goal", "Minutes", "Calories", "Volume", "Best lifts", ""], progress.map((p) => `<tr><td>${esc(name(p.memberId))}</td><td>${p.totalSessions}</td><td>${p.sessionsThisWeek}</td><td><div class="bar"><i style="width:${p.weeklyGoalPct}%"></i></div> ${p.weeklyGoalPct}%</td><td>${p.totalMinutes}</td><td>${p.totalCalories}</td><td>${p.totalVolumeKg.toLocaleString()} kg</td><td>${p.bestLifts.slice(0, 2).map((b) => esc(b.exercise) + " " + b.bestLoadKg + "kg").join(" · ") || "—"}</td><td><a class="link" onclick="goMember(${p.memberId})">Record</a></td></tr>`).join(""));
  },
  async waitlist(c) {
    const { waitlist } = await api("/waitlist");
    c.innerHTML = (waitlist.length ? table(["Class", "Date", "Position", "Member", "Joined", ""], waitlist.map((w) => `<tr><td>${esc(w.session.className)}</td><td>${w.session.date} ${w.session.startTime}</td><td>#${w.position}</td><td>${esc(w.member.fullName)}</td><td>${esc(w.joinedAt)}</td><td><button class="btn danger" onclick="leaveWaitlist(${w.id})">Remove</button></td></tr>`).join("")) : "<div class='card'>No one is waiting right now. When a full class frees a place, the head of its queue is promoted automatically.</div>");
  },
  async bookings(c) {
    const { bookings } = await api("/bookings");
    c.innerHTML = table(["Reference", "Member", "Class", "When", "Status", "Source", ""], bookings.map((b) => `<tr><td>${b.reference}</td><td>${b.member ? esc(b.member.fullName) : ""}</td><td>${b.session ? esc(b.session.className) : ""}</td><td>${b.session ? b.session.date + " " + b.session.startTime : ""}</td><td><span class="badge">${b.status}</span></td><td>${b.source}</td><td>${b.status === "confirmed" ? `<button class="btn" onclick="markAtt(${b.id},'attended')">Attended</button> <button class="btn" onclick="markAtt(${b.id},'no_show')">No-show</button> <button class="btn danger" onclick="cancelBooking(${b.id},true)">Cancel</button>` : ""}</td></tr>`).join(""));
  },
  async notifications(c) {
    const { notifications, unreadCount } = await api("/notifications");
    c.innerHTML = `<div class="row"><p><strong>${unreadCount} unread</strong></p><button class="btn" onclick="readAll()">Mark all read</button></div><form id="ann" class="card form"><h3>Send announcement</h3><label>Title<input id="ann-t" required></label><label>Message<textarea id="ann-b" required></textarea></label><button class="btn primary">Send to staff feed</button></form>` +
      notifications.map((n) => `<div class="card"><strong>${esc(n.title)}</strong> <span class="badge">${n.audience}</span> ${n.isRead ? "" : '<span class="badge warn">Unread</span>'}<p class="muted">${esc(n.body)}</p><p class="small muted">${esc(n.createdAt)}${n.member ? " · " + esc(n.member.fullName) : ""} · ${esc(n.type)}</p>${n.isRead ? "" : `<button class="btn" onclick="markRead(${n.id})">Mark read</button>`}</div>`).join("");
    $("#ann").addEventListener("submit", async (e) => { e.preventDefault(); try { await post("/notifications", { title: $("#ann-t").value, body: $("#ann-b").value }); flash("Announcement sent"); show("notifications"); } catch (err) { flash(err.message); } });
  },
  async reports(c) {
    const { reports: r } = await api("/reports");
    c.innerHTML = `<div class="grid cols4">${[["Upcoming sessions", r.upcomingSessions], ["Upcoming booked", r.upcomingBooked + " / " + r.upcomingCapacity], ["Fill rate", r.fillPct + "%"], ["Waitlist promotions", r.waitlistPromotions]].map(([l, v]) => `<div class="card"><div class="kpi">${esc(v)}</div><div class="kpi-label">${l}</div></div>`).join("")}</div>
      <h3>Bookings by class</h3>` + table(["Class", "Bookings"], r.bookingsByClass.map((b) => `<tr><td>${esc(b.name)}</td><td>${b.bookings}</td></tr>`).join("")) +
      `<h3>Revenue by plan</h3>` + table(["Plan", "Members", "Monthly recurring"], r.revenueByPlan.map((p) => `<tr><td>${esc(p.plan)}</td><td>${p.members}</td><td>${p.monthlyRecurringGbp}</td></tr>`).join(""));
  },
  async settings(c) {
    const { settings: s } = await api("/settings");
    const fields = [["gym_name", "Gym name"], ["gym_address", "Address"], ["gym_phone", "Phone"], ["gym_email", "Email"], ["opening_hours", "Opening hours"], ["waitlist_promotion", "Waitlist promotion"], ["booking_window_days", "Booking window (days)"], ["cancellation_cutoff_hours", "Cancellation cutoff (hours)"]];
    c.innerHTML = `<form id="set" class="card form"><h3>Gym settings</h3>${fields.map(([k, l]) => `<label>${l}<input data-key="${k}" value="${esc(s[k] || "")}"></label>`).join("")}<button class="btn primary">Save settings</button><p class="muted small">Signed in as ${esc(user.fullName)} (${esc(user.role)}). Only managers can save settings.</p></form>`;
    $("#set").addEventListener("submit", async (e) => { e.preventDefault(); const body = {}; document.querySelectorAll("#set input").forEach((i) => { body[i.dataset.key] = i.value; }); try { await put("/settings", body); flash("Settings saved"); } catch (err) { flash(err.message); } });
  },
};
window.goSession = (id) => show("class-detail", { sessionId: id });
window.goMember = (id) => show("member-record", { memberId: id });
window.cancelBooking = async (id, overview) => { try { const r = await patch("/bookings/" + id + "/cancel"); flash("Cancelled " + r.reference + (r.promoted ? " — promoted " + r.promoted.reference : "")); show(overview ? "bookings" : "class-detail"); } catch (e) { flash(e.message); } };
window.markAtt = async (id, status) => { try { await patch("/bookings/" + id + "/attendance", { status }); flash("Marked " + status); show("bookings"); } catch (e) { flash(e.message); } };
window.cancelMembership = async (id) => { try { await patch("/memberships/" + id + "/cancel"); flash("Membership cancelled"); show("memberships"); } catch (e) { flash(e.message); } };
window.leaveWaitlist = async (id) => { try { await api("/waitlist/" + id, { method: "DELETE" }); flash("Removed from waiting list"); show("waitlist"); } catch (e) { flash(e.message); } };
window.markRead = async (id) => { try { await patch("/notifications/" + id + "/read"); show("notifications"); } catch (e) { flash(e.message); } };
window.readAll = async () => { try { await post("/notifications/read-all"); show("notifications"); } catch (e) { flash(e.message); } };

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const r = await fetch(API + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: $("#login-email").value, password: $("#login-password").value }) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error.message);
    token = j.data.token; user = j.data.user; localStorage.setItem("iw_token", token);
    $("#login-view").classList.add("hidden"); $("#app-view").classList.remove("hidden");
    $("#user-chip").textContent = user.fullName + " · " + user.role; show("dashboard");
  } catch (err) { $("#login-error").textContent = err.message; }
});
$("#logout-btn").addEventListener("click", async () => { try { await post("/auth/logout"); } catch {} token = ""; localStorage.removeItem("iw_token"); location.reload(); });
(async () => { if (token) { try { const d = await api("/auth/me"); user = d.user; $("#login-view").classList.add("hidden"); $("#app-view").classList.remove("hidden"); $("#user-chip").textContent = user.fullName + " · " + user.role; show("dashboard"); } catch { token = ""; } } })();
