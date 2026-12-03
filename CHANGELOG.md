# Changelog

All notable changes to **IronWorks Gym Management SaaS** will be documented in this file.

This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and [Conventional Commits](https://www.conventionalcommits.org/).

---

## [1.0.0] — 2026-11-11

### 🎉 Initial Release by SPManchester Private Limited

The first production-ready release of IronWorks Gym Management SaaS — the staff-facing operations platform for IronWorks Gym, Ancoats, Manchester.

#### Added — Backend API (45 endpoints, zero npm dependencies)
- `POST /api/v1/auth/login` — scrypt password verification + opaque bearer token issuance
- `GET /api/v1/auth/me` — authenticated user profile
- `POST /api/v1/auth/logout` — token invalidation
- `GET /api/v1/staff` — list all staff users (manager only)
- `GET /api/v1/class-types` — full class type catalogue (12 types)
- `POST /api/v1/class-types` — create new class type (manager only)
- `GET /api/v1/sessions` — rolling 14-day programme with live capacity
- `GET /api/v1/sessions/:id` — single session detail with booked/capacity/waitlist
- `POST /api/v1/sessions` — schedule a new session with trainer clash protection (`409 TRAINER_CLASH`)
- `PATCH /api/v1/sessions/:id/cancel` — cancel a session
- `POST /api/v1/bookings` — desk booking with `IW-XXXXXX` reference; `409 CLASS_FULL` / `409 ALREADY_BOOKED`
- `GET /api/v1/bookings` — paginated bookings list with filters
- `GET /api/v1/bookings/:id` — single booking detail
- `PATCH /api/v1/bookings/:id/cancel` — cancel booking + automatic waitlist promotion
- `PATCH /api/v1/bookings/:id/attendance` — mark attended / no-show
- `POST /api/v1/waitlist` — join waitlist for a full session
- `GET /api/v1/waitlist` — all active waitlist entries with queue positions
- `DELETE /api/v1/waitlist/:id` — remove from waitlist
- `GET /api/v1/members` — searchable member list
- `POST /api/v1/members` — create new member
- `GET /api/v1/members/:id` — member profile
- `PUT /api/v1/members/:id` — update member profile
- `GET /api/v1/members/:id/bookings` — member booking history
- `GET /api/v1/plans` — the three membership plans
- `GET /api/v1/memberships` — membership records with status
- `POST /api/v1/memberships` — join / switch plan (closes previous active plan atomically)
- `PATCH /api/v1/memberships/:id/cancel` — cancel active membership
- `GET /api/v1/payments` — payment history with totals
- `POST /api/v1/payments` — record manual payment
- `PATCH /api/v1/payments/:id/refund` — mark payment refunded
- `GET /api/v1/trainers` — trainer profiles
- `GET /api/v1/trainers/:id` — single trainer + sessions
- `POST /api/v1/trainers` — add trainer (manager only)
- `GET /api/v1/progress` — all member progress summaries
- `GET /api/v1/members/:id/progress` — computed progress (sessions, volume, minutes, calories, best lifts)
- `POST /api/v1/members/:id/workouts` — log a workout entry
- `GET /api/v1/dashboard` — 8 live KPIs
- `GET /api/v1/notifications` — staff and member notification feeds
- `POST /api/v1/notifications` — create notification (manager only)
- `PATCH /api/v1/notifications/:id/read` — mark single notification read
- `POST /api/v1/notifications/read-all` — bulk mark-all-read
- `GET /api/v1/reports` — fill rate, revenue, waitlist promotion stats
- `GET /api/v1/settings` — gym settings
- `PUT /api/v1/settings` — update settings (manager only)
- `GET /health` — health check with live member + session counts

#### Added — Web Dashboard (15 views, Vanilla JS SPA, no build step)
- Sign In, Dashboard, Class Programme, Class Detail & Bookings, New Class
- Members, Member Record, Memberships & Payments
- Trainers & Schedules, Member Progress
- Waiting Lists, Bookings Overview (attendance marking)
- Notifications, Reports, Settings

#### Added — Database
- 14-table SQLite schema with foreign keys and WAL mode
- Idempotent seed engine: 3 staff, 4 trainers, 12 class types, 3 plans, 8 members, rolling 14-day programme (36 sessions), bookings, waitlist, workouts, notifications, settings

#### Added — Tests & Verification
- `tests/run-tests.js` — 30-check live verification suite
- `VERIFICATION.md` — real test run output proving every business rule

#### Added — Documentation
- `README.md` — full project overview, screenshots, quick start, API reference, roadmap
- `PRD.md` — Product Requirements Document
- `TRD.md` — Technical Requirements Document
- `PROJECT-DETAILS.md` — portfolio entry and LinkedIn copy
- `docs/API.md` — full API contract with request/response examples
- `docs/FEATURES.md` — detailed feature reference

#### Added — Governance
- `LICENSE` — MIT, copyright SPManchester Private Limited 2026
- `CONTRIBUTING.md` — contribution guide with commit conventions
- `SECURITY.md` — vulnerability reporting policy
- `CODE_OF_CONDUCT.md` — Contributor Covenant v2.1
- `CHANGELOG.md` — this file

---

## [Unreleased]

### Planned
- Docker / Docker Compose support
- Email notifications via SMTP
- CSV / PDF report export
- OAuth2 / SSO staff login
- Multi-site support
- Stripe payment integration

---

> Maintained by **[SPManchester Private Limited](https://spmanchester.com)** · [info@spmanchester.com](mailto:info@spmanchester.com)
