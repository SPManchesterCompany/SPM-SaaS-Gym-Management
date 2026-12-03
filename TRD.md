# Technical Requirements Document (TRD) — IronWorks Gym Management SaaS

| Field | Detail |
|---|---|
| Project | **IronWorks Gym — Member & Class Management SaaS** (`spm-saas-gym-management`) |
| Document | Technical Requirements Document (TRD), version 1.0 |
| Date | 11 November 2026 |
| Prepared by | SPManchester — Software Development (https://spmanchester.com/) |
| Companion documents | PRD.md (what the product must do) · README.md (presentation & setup) · VERIFICATION.md (live test evidence) |
| As-built status | This TRD describes the system **as built and verified** in this package, then the production hardening path |

---

## 1. Architecture — zero level to high level

### 1.0 Zero level: the problem in one diagram

```
Gym team (desk)  ──►  ???  ──►  Programme, bookings, waitlists, plans, payments, coaches, progress
```
The team's knowledge lives in paper and spreadsheets. The product is the bridge: a dashboard the team works in, an API that owns the rules, and a database that owns the truth. The member app (companion product) writes into the same business rules — capacity, waitlist order, plan state — from the other side.

### 1.1 Level 1: system context

```
┌────────────────────┐        HTTP / JSON         ┌─────────────────────┐
│  Web dashboard     │  ───────────────────────►  │  REST API (Node.js) │
│  Vanilla JS SPA    │                            │  node:http server   │
│  served by the API │  ◄───────────────────────  │  zero dependencies  │
└────────────────────┘                            └──────────┬──────────┘
                                                             │ node:sqlite
                                                  ┌──────────▼──────────┐
                                                  │  SQLite database    │
                                                  │  14 tables, 1 file  │
                                                  └─────────────────────┘
```
Three deployable parts, all in this package: `web/`, `backend/`, `database/`. One process serves both the dashboard (static) and the API — the simplest possible deployment for a single-site gym business.

### 1.2 Level 2: backend internals

```
HTTP request
   │
   ▼
src/server.js ── http.createServer (PORT, default 4103)
   │
   ▼
src/app.js ── explicit router: [method, pattern, ...handlers]
   │            patterns support :id; OPTIONS + /health handled first;
   │            GET requests outside /api/ are served from web/ statically
   ├── middleware/auth.js ── Bearer token → staff_sessions → req.user { role }
   │                          requireRole(...) guards per route
   ├── middleware/validate.js ── email/date/time/required-field rules, toMinutes
   ├── routes/*.js ── auth · classes · bookings · members · memberships
   │                  trainers · progress · misc (dashboard/notifications/reports/settings)
   ├── utils/respond.js ── { ok, data } / { ok:false, error:{code,message} }, gbp()
   ├── utils/tokens.js ── scrypt hashing, session tokens, IW- references
   ▼
src/db.js ── DatabaseSync (node:sqlite), WAL mode, foreign keys ON,
             schema applied on first start; src/seed.js fills empty tables
   │
   ▼
middleware/errors.js ── ApiError → its status/code; anything else → safe 500
```

### 1.3 Level 3: web dashboard internals

```
web/index.html ── two shells: #login-view (sign-in card) and #app-view
   │              (sidebar nav + topbar + #content), styles.css, app.js
   ├── app.js ── token in localStorage; api() fetch wrapper unwraps
   │             { ok, data } and throws the API's plain-English message
   ├── VIEWS registry ── 14 signed-in views; nav() renders the sidebar,
   │             show(view) dispatches to VIEWS_FN[view]
   ├── VIEWS_FN ── one async renderer per view; every renderer fetches
   │             live data first, then binds its forms/buttons to POST/
   │             PATCH/PUT/DELETE calls and re-renders on success
   └── window actions ── goSession, goMember, cancelBooking (surfaces the
                         promoted booking), markAtt, cancelMembership,
                         leaveWaitlist, markRead, readAll
```

### 1.4 Level 4: the three transactions that define the system

**Booking + capacity (Class Detail / Bookings)**
```
POST /bookings {memberId, sessionId}
  ├─ requireAuth → staff member identified; member + session must exist
  ├─ already booked (confirmed/attended) → 409 ALREADY_BOOKED
  ├─ COUNT(confirmed,attended) >= session.capacity → 409 CLASS_FULL
  ├─ INSERT booking with unique IW- reference (UNIQUE constraint backstop)
  └─ INSERT member notification "Booking confirmed — IW-…"
```

**Cancel → promote (the waitlist engine)**
```
PATCH /bookings/:id/cancel
  ├─ booking must be confirmed, else 409 NOT_CANCELLABLE
  ├─ status → cancelled; cancellation notification to that member
  ├─ head of waitlist (ORDER BY created_at, id LIMIT 1), if capacity now free:
  │    INSERT booking (source='waitlist_promotion', new IW- reference)
  │    DELETE the waitlist row
  │    INSERT promotion notification to the promoted member
  └─ 200 { cancelled, reference, promoted } — the dashboard flashes the
     promoted reference so the desk can tell the member immediately
```

**Schedule → clash check (New Class)**
```
POST /sessions {classTypeId, trainerId, date, startTime, studio?, capacity?}
  ├─ validate ids, date, time; capacity defaults from the class type
  ├─ new interval = [start, start + class duration)
  ├─ any scheduled session for that trainer/date overlapping the interval
  │    → 409 TRAINER_CLASH naming the conflicting class and time
  └─ INSERT → 201 with the shaped session (live booked/spaces counts)
```

**Plan switch (Memberships & Payments)**
```
POST /memberships {memberId, planId}
  ├─ UPDATE memberships SET status='ended', ended_at=today WHERE member + active
  ├─ INSERT new active membership; INSERT payment (plan price, 'paid')
  └─ INSERT member notification; response reports previousClosed count
```

### 1.5 Design principles
1. **The API owns the rules** (capacity, waitlist order, clash, plan exclusivity); the dashboard renders and collects. Nothing business-critical is decided in the browser.
2. **Zero-dependency backend** so the whole system runs and can be audited anywhere Node 22.5+ exists — no install step, no supply chain.
3. **Money as integer pence** in storage; GBP strings produced by the API (`monthlyPriceGbp`, `amountGbp`, totals) via one helper, so the dashboard never formats currency.
4. **Roles enforced server-side in middleware** on every route — the UI hiding a button is presentation, never the security boundary.
5. **Computed, not stored, aggregates** — fill rates, progress totals, MRR and classes-this-week are always derived from the underlying records, so they can never drift.

## 2. Technology stack — every technology, and why

| Technology | Where | Why this choice |
|---|---|---|
| Node.js 22.5+ built-ins (`node:http`, `node:sqlite`, `node:crypto`) | backend | Zero installs; the entire stack is auditable in one sitting; matches the companion products |
| SQLite (WAL, foreign keys ON) | database | One-file storage sized exactly to a single-site gym; schema also shipped as `database/schema.sql` |
| Vanilla HTML/CSS/JS | web | A staff dashboard needs no build pipeline; it loads instantly, is served by the API process itself, and any web developer can maintain it |
| scrypt (`node:crypto`) | auth | Per-user salted password hashing from the standard library; opaque session tokens (no JWT trust surface) |
| Python 3 + PIL | preview | Deterministic 1440×900 screenshot rendering of every view for the portfolio package |
| Node `fetch` test script | tests | The verification suite (`tests/run-tests.js`) runs anywhere Node runs, against any base URL |

## 3. API contract (45 endpoints)

Base: `/api/v1` (plus `GET /health`). All responses are `{ ok: true, data }` or `{ ok: false, error: { code, message } }`. All routes except login and health require `Authorization: Bearer <token>`. Role column: M = manager, R = reception, T = trainer.

| Method & path | Roles | Purpose / key responses |
|---|---|---|
| `GET /health` | public | Service status, member and session counts |
| `POST /auth/login` | public | 200 `{token, user}` · 401 INVALID_CREDENTIALS |
| `GET /auth/me` | M/R/T | Current staff user |
| `POST /auth/logout` | M/R/T | Deletes the session |
| `GET /staff` | M/R/T | Staff list with roles |
| `GET /class-types` | M/R/T | 12 class types with defaults |
| `POST /class-types` | M | Create type · 409 DUPLICATE |
| `GET /sessions` | M/R/T | Programme; filters `date`, `from`, `trainerId`; live booked/spaces/waitlist |
| `GET /sessions/:id` | M/R/T | Session + bookings + ordered waitlist |
| `POST /sessions` | M/R | Schedule · 409 TRAINER_CLASH · 422 VALIDATION |
| `PATCH /sessions/:id/cancel` | M/R | Cancel session + staff notification |
| `POST /bookings` | M/R/T | Book · 201 with `IW-` reference · 409 CLASS_FULL / ALREADY_BOOKED |
| `GET /bookings` | M/R/T | Filters `memberId`, `sessionId`, `status` |
| `GET /bookings/:id` | M/R/T | Single booking, shaped with member + session |
| `PATCH /bookings/:id/cancel` | M/R/T | Cancel → promotes waitlist head; returns `promoted` |
| `PATCH /bookings/:id/attendance` | M/R/T | `attended` / `no_show` |
| `POST /waitlist` | M/R/T | Join full class · 201 `{position}` · 409 SPACES_AVAILABLE / ALREADY_WAITLISTED |
| `GET /waitlist` | M/R/T | All queues with computed positions |
| `DELETE /waitlist/:id` | M/R/T | Remove queue entry |
| `GET /members` | M/R/T | List (+ `search`), each with active plan + upcoming count |
| `POST /members` | M/R | Add member · 409 EMAIL_IN_USE |
| `GET /members/:id` | M/R/T | Member shape |
| `PUT /members/:id` | M/R | Update name/phone/goal/status |
| `GET /members/:id/bookings` | M/R/T | Member's booking history |
| `GET /plans` | M/R/T | 3 plans with benefits + active-member counts |
| `GET /memberships` | M/R/T | Membership history (filter `memberId`) |
| `POST /memberships` | M/R | Join/switch — closes previous, records payment · 201 |
| `PATCH /memberships/:id/cancel` | M/R | Cancel active membership |
| `GET /payments` | M/R/T | Payments + `totalPaidGbp` (filter `memberId`) |
| `POST /payments` | M/R | Record a desk payment |
| `PATCH /payments/:id/refund` | M | Refund a paid payment |
| `GET /trainers` | M/R/T | Trainers with live classes-this-week |
| `GET /trainers/:id` | M/R/T | Trainer + upcoming schedule |
| `POST /trainers` | M | Add trainer |
| `GET /progress` | M/R/T | Computed totals for all active members |
| `GET /members/:id/progress` | M/R/T | Totals + best lifts + workout list |
| `POST /members/:id/workouts` | M/R/T | Log a workout; returns recomputed totals |
| `GET /dashboard` | M/R/T | 8 KPIs + today's shaped classes |
| `GET /notifications` | M/R/T | Feed (filter `audience`) + unread count |
| `POST /notifications` | M/R | Announcement (staff or to one member) |
| `PATCH /notifications/:id/read` | M/R/T | Mark one read |
| `POST /notifications/read-all` | M/R/T | Mark all read |
| `GET /reports` | M/R/T | Fill, promotions, no-shows, by-class, revenue by plan |
| `GET /settings` | M/R/T | All settings as a key/value object |
| `PUT /settings` | M | Persist settings · 403 for other roles |

## 4. Data model (14 tables)

| Table | Key columns | Notes |
|---|---|---|
| `staff_users` | full_name, email UNIQUE, password_hash (scrypt), role CHECK, trainer_id FK | Roles: manager/reception/trainer |
| `staff_sessions` | token PK, user_id FK, expires_at | Opaque bearer sessions |
| `members` | full_name, email UNIQUE, phone, goal, status | The gym's members (mirrors the app's accounts) |
| `trainers` | name, title, specialism, rating, certifications | 4 seeded coaches |
| `class_types` | name UNIQUE, category, duration_minutes, intensity, default_capacity | 12 seeded types |
| `class_sessions` | class_type_id FK, trainer_id FK, session_date, start_time, studio, capacity, status | Generated 14 days out from the weekly template |
| `bookings` | reference UNIQUE (`IW-…`), member_id FK, session_id FK, status, source | Source: desk / member_app / waitlist_promotion |
| `waitlist` | member_id FK, session_id FK, created_at, UNIQUE(member, session) | Queue order = created_at, id |
| `plans` | name, monthly_price_pence, benefits (pipe list) | £29 / £42 / £79 |
| `memberships` | member_id FK, plan_id FK, status, started_at, ended_at | At most one `active` per member — enforced by the switch transaction |
| `payments` | membership_id FK, member_id FK, amount_pence, method, status | paid / refunded / failed |
| `workouts` | member_id FK, workout_date, exercise, sets, reps, load_kg, duration_minutes, calories | Volume computed as sets×reps×load |
| `notifications` | audience (staff/member), member_id FK, type, title, body, is_read | Both audiences in one table |
| `settings` | key PK, value | Gym identity + policy values |

Indexes: sessions by date/time; bookings by session+status and member+status; waitlist by session+join order; workouts by member+date.

## 5. Security

- Passwords: scrypt with per-user random salt, constant-time comparison (`timingSafeEqual`).
- Sessions: 256-bit random tokens, stored server-side, 72-hour expiry (configurable), deleted on logout.
- Roles: `requireRole` middleware per route (see §3); a valid token never implies a permission.
- Validation: every write validates presence, formats (email/date/time) and referential existence before touching the database; all SQL is parameterised.
- Errors: known API errors keep their status/code; unexpected errors return a safe generic 500 with no internals.
- Scope note: v1.0 is a portfolio-grade single-site deployment; production hardening (§8) covers TLS, backups and rate limiting.

## 6. Seed design

`seed.js` is idempotent (fills only empty tables) and runs automatically on first server start. It loads: 4 trainers, 12 class types, 3 plans, 8 settings, 3 staff accounts, 8 members each with an active membership and a paid payment, a rolling 14-day programme (36 sessions) generated from the 18-session weekly template, bookings filling the next Olympic Lifting session to 5 of 6 with one member waitlisted, 8 workout entries across 5 members, and starter notifications for both audiences.

## 7. Testing

`tests/run-tests.js` (Node, global `fetch`) runs 30 assertions against a live server on a fresh database: health; all three role logins; 401 cases; 403 role enforcement; member creation; capacity-2 session creation; booking with `IW-` references including the **last place**; **409 CLASS_FULL**; **409 ALREADY_BOOKED**; waitlist position 1; **cancel → automatic promotion** (reference + notification + session full again); plan join then **switch closing the previous plan** (1 active + 1 ended, £71 of payments); **409 TRAINER_CLASH** plus the same slot succeeding with a free trainer; workout logging and **computed progress totals** (2 sessions, 4,100 kg, 90 min, 720 kcal, best lifts); dashboard and reports aggregates. Full real output: VERIFICATION.md. Additionally, `node --check` passes on all 18 backend JavaScript files and the web bundle (`web/app.js`).

## 8. Production hardening path

TLS termination and HSTS in front of the process · scheduled SQLite backups (or migration to Postgres on the same schema) · rate limiting on login · audit log table for staff actions · Direct Debit integration for payment collection · device-push delivery for member notifications (records already exist) · multi-site tenancy (a `site_id` column pattern is compatible with the current schema).

## 9. Complete file inventory

| # | File | Purpose |
|---|---|---|
| 1 | `README.md` | Presentation, setup, API summary |
| 2 | `PRD.md` | Product requirements |
| 3 | `TRD.md` | This document |
| 4 | `PROJECT-DETAILS.md` | Portfolio entry + LinkedIn draft |
| 5 | `VERIFICATION.md` | Live test evidence |
| 6 | `backend/package.json` | Package metadata; start/seed/check scripts |
| 7 | `backend/README.md` | Backend run notes |
| 8 | `backend/src/server.js` | HTTP entry point (port 4103) |
| 9 | `backend/src/app.js` | Router, health, static web serving |
| 10 | `backend/src/db.js` | SQLite setup + schema (14 tables) |
| 11 | `backend/src/seed.js` | Idempotent seed loader |
| 12 | `backend/src/seed-data.js` | Catalogue, template, plans, members, workouts, settings |
| 13 | `backend/src/routes/auth.js` | Login/me/logout + staff list (4 routes) |
| 14 | `backend/src/routes/classes.js` | Class types + sessions + clash check (6 routes) |
| 15 | `backend/src/routes/bookings.js` | Bookings + waitlist + promotion engine (8 routes) |
| 16 | `backend/src/routes/members.js` | Members CRUD + member bookings (5 routes) |
| 17 | `backend/src/routes/memberships.js` | Plans, memberships, payments (7 routes) |
| 18 | `backend/src/routes/trainers.js` | Trainers + schedules (3 routes) |
| 19 | `backend/src/routes/progress.js` | Progress computation + workout logging (3 routes) |
| 20 | `backend/src/routes/misc.js` | Dashboard, notifications, reports, settings (8 routes) |
| 21 | `backend/src/middleware/auth.js` | Bearer auth + role guards |
| 22 | `backend/src/middleware/validate.js` | Validation helpers |
| 23 | `backend/src/middleware/errors.js` | ApiError + central handler |
| 24 | `backend/src/utils/respond.js` | JSON responses, body parsing, gbp() |
| 25 | `backend/src/utils/tokens.js` | scrypt, tokens, IW- references |
| 26 | `database/schema.sql` | Canonical schema (mirrors db.js) |
| 27 | `database/seed.sql` | Human-readable seed summary |
| 28 | `database/README.md` | Database design notes |
| 29 | `web/index.html` | Dashboard shell (sign-in + app) |
| 30 | `web/styles.css` | Graphite/volt design system |
| 31 | `web/app.js` | API client + all 14 signed-in views |
| 32 | `preview/make_screenshots.py` | PIL renderer for all 15 views (1440×900) |
| 33–47 | `screenshots/01-sign-in.png` … `screenshots/15-settings.png` | One PNG per view (15) |
| 48 | `tests/run-tests.js` | Live verification suite (30 checks) |

**Totals:** 48 files · 18 backend JavaScript files + 3 web files + 1 test file · 45 endpoints (44 API routes + health) · 14 tables · 15 views/screenshots.
