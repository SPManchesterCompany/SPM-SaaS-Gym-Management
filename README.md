<div align="center">

# 🏋️ IronWorks Gym — Member & Class Management SaaS

### *Enterprise-grade gym operations platform: capacity-safe bookings, automatic waitlist promotion, trainer clash protection & live member progress — zero external dependencies.*

<br/>

[![License: MIT](https://img.shields.io/badge/License-MIT-C6F232.svg?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-zero-C6F232?style=for-the-badge)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-FF6B1A?style=for-the-badge)](CONTRIBUTING.md)
[![REST API](https://img.shields.io/badge/REST%20API-45%20endpoints-0B0B0E?style=for-the-badge)](docs/API.md)
[![Views](https://img.shields.io/badge/dashboard-15%20views-15151B?style=for-the-badge)](docs/FEATURES.md)
[![Built by SPManchester](https://img.shields.io/badge/Built%20by-SPManchester%20Private%20Limited-FF6B1A?style=for-the-badge)](https://spmanchester.com)

<br/>

> **Built with ❤️ by [SPManchester Private Limited](https://spmanchester.com) — Manchester's leading software development & digital solutions company.**

<br/>

[🌐 Live Demo](#-demo) · [📖 Documentation](docs/) · [🚀 Quick Start](#-quick-start) · [🔌 API Reference](docs/API.md) · [🤝 Contributing](CONTRIBUTING.md) · [📧 Support](mailto:info@spmanchester.com)

</div>

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Screenshots](#-screenshots--every-view-desktop-1440900)
- [Architecture](#-architecture)
- [Key Features](#-key-features)
- [The 15 Views](#-the-15-dashboard-views)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-at-a-glance-45-endpoints)
- [Project Structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [Security](#-security)
- [License](#-license)
- [About SPManchester](#-about-spmanchester-private-limited)

---

## 🎯 Overview

**IronWorks Gym Management SaaS** is the complete staff-facing operations platform for IronWorks Gym — a strength, conditioning & combat gym in Ancoats, Manchester. It is part of SPManchester's three-layer product story for the business:

| Layer | Product | Stack |
|---|---|---|
| 01 | IronWorks Gym **Website** | Web Development |
| 02 | IronWorks Gym **Member App** | Mobile App Development |
| **03** | **IronWorks Gym Management SaaS** ← *this repo* | **Node.js SaaS** |

All three share the same class catalogue, the same three membership plans, and the same `IW-` booking reference format — one API, one source of truth.

### The Problem It Solves

> *Independent gyms run classes and memberships on paper, spreadsheets and social posts.*

This platform gives gym teams **chain-level operational control** from a single desktop dashboard:

- ❌ **No oversold class** — the API counts confirmed bookings on every request; `409 CLASS_FULL` is impossible to bypass
- ❌ **No wasted place** — cancelling a confirmed booking promotes the waitlist head automatically in the same transaction
- ❌ **No double-scheduled coach** — trainer clash detection returns `409 TRAINER_CLASH` naming the exact conflict
- ❌ **No duplicate memberships** — switching plans closes the previous one and records payment atomically
- ✅ **A number for everything** — every booking has a unique `IW-XXXXXX` reference matching the member app

---

## 🖥️ Screenshots — Every View (Desktop, 1440×900)

| Sign In | Dashboard | Class Programme | Class Detail & Bookings |
|---|---|---|---|
| ![Sign in](screenshots/01-sign-in.png) | ![Dashboard](screenshots/02-dashboard.png) | ![Class Programme](screenshots/03-class-programme.png) | ![Class Detail](screenshots/04-class-detail-bookings.png) |

| New Class | Members | Member Record | Memberships & Payments |
|---|---|---|---|
| ![New Class](screenshots/05-new-class.png) | ![Members](screenshots/06-members.png) | ![Member Record](screenshots/07-member-record.png) | ![Memberships](screenshots/08-memberships-payments.png) |

| Trainers & Schedules | Member Progress | Waiting Lists | Bookings Overview |
|---|---|---|---|
| ![Trainers](screenshots/09-trainers-schedules.png) | ![Progress](screenshots/10-member-progress.png) | ![Waiting Lists](screenshots/11-waiting-lists.png) | ![Bookings](screenshots/12-bookings-overview.png) |

| Notifications | Reports | Settings |
|---|---|---|
| ![Notifications](screenshots/13-notifications.png) | ![Reports](screenshots/14-reports.png) | ![Settings](screenshots/15-settings.png) |

---

## 🏗 Architecture

```mermaid
flowchart TD
    Browser["🌐 Web Dashboard\n(Vanilla JS SPA — web/)"]
    API["⚙️ REST API Server\n(Node.js — backend/src/)"]
    DB["🗄️ SQLite Database\n(14 tables — node:sqlite)"]
    Auth["🔐 Auth Middleware\nBearer tokens · scrypt · role guards"]
    Routes["📡 Route Modules\nauth · classes · bookings · members\nmemberships · trainers · progress · misc"]
    Seed["🌱 Seed Engine\nStaff · catalogue · rolling 14-day programme\nmembers · memberships · workouts"]

    Browser -->|"fetch() → GET/POST/PATCH"| API
    API --> Auth
    Auth --> Routes
    Routes --> DB
    API --> Seed
    Seed --> DB
```

### Key Architectural Decisions

| Decision | Rationale |
|---|---|
| **Zero npm dependencies** | `node:http`, `node:sqlite`, `node:crypto` only — no supply-chain risk, no install step, instant cold start |
| **Opaque bearer tokens** | Stateless sessions; `scrypt` password hashing with per-user salts |
| **Role-based access control** | Manager / reception / trainer — enforced per route, not per view |
| **Atomic business rules** | Capacity check + booking, cancel + promote, plan switch + close all in one DB transaction path |
| **Live computed progress** | Volume, MRR and KPIs computed on-the-fly from raw rows — no stale counters |
| **Static file serving** | Backend hosts `web/` itself — single process, single port, no nginx |

---

## ✨ Key Features

### 🔐 Role-Based Staff Access
Three roles (`manager`, `reception`, `trainer`) with scrypt-hashed passwords and expiring bearer tokens. The API enforces role boundaries on every request:
- `manager` — full access including settings, refunds, class types and trainer management
- `reception` — bookings, members, memberships, scheduling and notifications
- `trainer` — read-only access to programme, members and progress (linked to their coach record)
- Attempting a forbidden action returns `403 FORBIDDEN` with the exact role required

### 📅 Live Class Programme
A rolling **14-day programme** (36 sessions) generated from an **18-session weekly template** across **12 class types** and **4 trainers**. Every session shows real booked/capacity, spaces left and waiting-list depth — always accurate, never cached.

### 🎟️ Capacity-Safe Desk Booking
Book any member into any session in seconds. Every booking:
- Receives a unique `IW-XXXXXX` reference (hex, 16M combinations), identical format to the member app
- Is refused with `409 CLASS_FULL` if the session is at capacity
- Is refused with `409 ALREADY_BOOKED` on a duplicate attempt

### ⏳ Automatic Waitlist Promotion
Cancelling a confirmed booking:
1. Promotes the **head of the queue** in the same atomic operation
2. Creates their booking with `source: "waitlist_promotion"` and a fresh `IW-` reference
3. Writes **notifications to both members** (cancellation + promotion)

No cron job. No second request. One cancellation, one promotion.

### 🧑‍🏫 Trainer Clash Protection
Scheduling a session that **overlaps** (not just starts at the same time) an existing session for the same trainer returns `409 TRAINER_CLASH` with the exact conflicting class named. The same slot with a free trainer succeeds immediately.

### 💳 Memberships & Payments
Three no-contract plans from the member app:

| Plan | Price | Access |
|---|---|---|
| Off-Peak | £29/mo | 09:00–16:00 weekdays + all weekend |
| All Access | £42/mo | Unlimited, 05:30–23:00 every day |
| All Access + Coaching | £79/mo | Everything + monthly 1-to-1 coaching |

Joining or switching records the payment automatically. **A member can never hold two active plans** — switching closes the previous one atomically.

### 📈 Member Progress (Computed Live)
Per-member record with training totals computed from the workout log:
- Sessions, total minutes, total calories
- Volume = **sets × reps × load_kg** (never stored as a counter)
- Best lifts by exercise
- Weekly goal percentage

### 📊 Dashboard KPIs
Eight live KPIs on sign-in: active members, active memberships, MRR, revenue collected, classes today, today's bookings, waitlist entries, and pending notifications.

### 🔔 Notifications
Two audiences: **staff** (operations alerts) and **member** (booking confirmations, waitlist promotions, membership activations). Bulk mark-all-read supported.

### 📋 Reports
- Upcoming fill rate by session
- Bookings by class type
- Waitlist promotions count
- Revenue breakdown and Monthly Recurring Revenue by plan

---

## 🧭 The 15 Dashboard Views

| # | View | Key Actions |
|---|---|---|
| 1 | **Sign In** | Staff login with role detection |
| 2 | **Dashboard** | 8 KPIs + today's sessions |
| 3 | **Class Programme** | 14-day rolling schedule |
| 4 | **Class Detail & Bookings** | Book in / add to waitlist / cancel |
| 5 | **New Class** | Schedule with clash protection + class type selector |
| 6 | **Members** | Add member + searchable list |
| 7 | **Member Record** | Profile, bookings, membership history |
| 8 | **Memberships & Payments** | Join / switch plans + payment history |
| 9 | **Trainers & Schedules** | Coach profiles + their session history |
| 10 | **Member Progress** | Computed totals, best lifts, goal % |
| 11 | **Waiting Lists** | All active queues with positions |
| 12 | **Bookings Overview** | Attendance marking (attended / no-show) |
| 13 | **Notifications** | Staff + member notification feeds |
| 14 | **Reports** | Fill rate, revenue, promotions |
| 15 | **Settings** | Gym identity, hours, waitlist & booking policy |

---

## 🛠 Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Frontend** | Vanilla HTML / CSS / JS (SPA, `web/`) | Zero build step — load instantly, serve statically from the same process |
| **Backend** | Node.js 22.5+ built-in modules only | `node:http` · `node:sqlite` · `node:crypto` — zero supply-chain risk |
| **Database** | SQLite — 14 tables, WAL mode | Embedded, zero-config, battle-tested; schema + seed included |
| **Auth** | Opaque bearer tokens, scrypt + per-user salts | Native crypto, no JWT library needed |
| **Design** | Dark graphite `#0B0B0E`, volt lime `#C6F232`, energy orange `#FF6B1A` | IronWorks brand identity, consistent with website and member app |

---

## 🚀 Quick Start

### Prerequisites

| Requirement | Minimum version |
|---|---|
| [Node.js](https://nodejs.org/) | **22.5.0** (uses `node:sqlite` built-in) |
| Operating System | macOS · Linux · Windows |
| Disk space | ~5 MB (no node_modules) |

### 1 · Clone the Repository

```bash
git clone https://github.com/serviceprovidermanchester/spm-saas-gym-management.git
cd spm-saas-gym-management
```

### 2 · Configure Environment (Optional)

```bash
cp .env.example .env
# Edit .env to customise PORT, DB_PATH, etc. (defaults work out of the box)
```

### 3 · Start the Server

```bash
cd backend
node src/server.js
```

> The database is **created and seeded automatically** on first start. No manual step needed.

Alternatively, seed first then start:

```bash
cd backend
node src/seed.js    # populate the database
node src/server.js  # start the HTTP server
```

### 4 · Open the Dashboard

Navigate to **[http://localhost:4103/](http://localhost:4103/)** and sign in with a seeded staff account:

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Manager** | `manager@ironworksgym.co.uk` | `Manage2026!` | Full access — settings, refunds, class types, trainers |
| **Reception** | `desk@ironworksgym.co.uk` | `Desk2026!` | Bookings, members, memberships, scheduling, notifications |
| **Trainer** | `dee@ironworksgym.co.uk` | `Coach2026!` | Read — programme, members, progress (linked to Dee Okafor) |

### 5 · Verify It Works

```bash
curl http://localhost:4103/health
# → {"ok":true,"data":{"service":"ironworks-gym-management-api","status":"healthy",...}}
```

### 6 · Run the Full Verification Suite

```bash
# In a separate terminal, with the server running on port 4103:
BASE=http://localhost:4103 node tests/run-tests.js
# → 30 passed, 0 failed
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and adjust as needed. All variables are optional — defaults run out of the box.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4103` | HTTP port the server listens on |
| `HOST` | `0.0.0.0` | Bind address |
| `DB_PATH` | `backend/data/ironworks-gym.sqlite` | SQLite database file path |
| `TOKEN_TTL_HOURS` | `72` | Bearer session lifetime in hours |
| `NODE_ENV` | `development` | `production` disables verbose error details |

---

## 🔌 API at a Glance (45 Endpoints)

Base path: `/api/v1` · Health: `GET /health`

All authenticated endpoints require `Authorization: Bearer <token>` obtained from `POST /api/v1/auth/login`.

| Area | Method | Endpoint | Auth |
|---|---|---|---|
| **Health** | GET | `/health` | None |
| **Auth** | POST | `/api/v1/auth/login` | None |
| | GET | `/api/v1/auth/me` | Any |
| | POST | `/api/v1/auth/logout` | Any |
| | GET | `/api/v1/staff` | Manager |
| **Classes** | GET | `/api/v1/class-types` | Any |
| | POST | `/api/v1/class-types` | Manager |
| | GET | `/api/v1/sessions` | Any |
| | GET | `/api/v1/sessions/:id` | Any |
| | POST | `/api/v1/sessions` | Manager/Reception |
| | PATCH | `/api/v1/sessions/:id/cancel` | Manager |
| **Bookings** | POST | `/api/v1/bookings` | Reception+ |
| | GET | `/api/v1/bookings` | Reception+ |
| | GET | `/api/v1/bookings/:id` | Reception+ |
| | PATCH | `/api/v1/bookings/:id/cancel` | Reception+ |
| | PATCH | `/api/v1/bookings/:id/attendance` | Reception+ |
| **Waitlist** | POST | `/api/v1/waitlist` | Reception+ |
| | GET | `/api/v1/waitlist` | Reception+ |
| | DELETE | `/api/v1/waitlist/:id` | Reception+ |
| **Members** | GET | `/api/v1/members` | Any |
| | POST | `/api/v1/members` | Reception+ |
| | GET | `/api/v1/members/:id` | Any |
| | PUT | `/api/v1/members/:id` | Reception+ |
| | GET | `/api/v1/members/:id/bookings` | Any |
| **Memberships** | GET | `/api/v1/plans` | Any |
| | GET | `/api/v1/memberships` | Reception+ |
| | POST | `/api/v1/memberships` | Reception+ |
| | PATCH | `/api/v1/memberships/:id/cancel` | Manager |
| | GET | `/api/v1/payments` | Manager |
| | POST | `/api/v1/payments` | Manager |
| | PATCH | `/api/v1/payments/:id/refund` | Manager |
| **Trainers** | GET | `/api/v1/trainers` | Any |
| | GET | `/api/v1/trainers/:id` | Any |
| | POST | `/api/v1/trainers` | Manager |
| **Progress** | GET | `/api/v1/progress` | Any |
| | GET | `/api/v1/members/:id/progress` | Any |
| | POST | `/api/v1/members/:id/workouts` | Reception+ |
| **Misc** | GET | `/api/v1/dashboard` | Any |
| | GET | `/api/v1/notifications` | Any |
| | POST | `/api/v1/notifications` | Manager |
| | PATCH | `/api/v1/notifications/:id/read` | Any |
| | POST | `/api/v1/notifications/read-all` | Any |
| | GET | `/api/v1/reports` | Manager |
| | GET | `/api/v1/settings` | Any |
| | PUT | `/api/v1/settings` | Manager |

> Every business rule was exercised live — see [VERIFICATION.md](VERIFICATION.md) for the real 30-check test run.

---

## 📂 Project Structure

```
spm-saas-gym-management/
│
├── .github/                        GitHub community & automation
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── PULL_REQUEST_TEMPLATE.md
│
├── backend/                        Node.js REST API + static host
│   └── src/
│       ├── server.js               HTTP entry point (port 4103)
│       ├── app.js                  Router + static web/ serving
│       ├── db.js                   SQLite schema (14 tables) + WAL
│       ├── seed.js                 Seed loader — idempotent
│       ├── seed-data.js            Class types, trainers, plans, members, workouts
│       ├── routes/
│       │   ├── auth.js             Login · me · logout · staff list
│       │   ├── classes.js          Class types · sessions · scheduling
│       │   ├── bookings.js         Book · cancel · attendance · waitlist
│       │   ├── members.js          CRUD · member bookings
│       │   ├── memberships.js      Plans · join/switch · payments · refund
│       │   ├── trainers.js         Trainer CRUD
│       │   ├── progress.js         Workout log · computed totals
│       │   └── misc.js             Dashboard · notifications · reports · settings
│       ├── middleware/
│       │   ├── auth.js             requireAuth() · roleGuard()
│       │   ├── errors.js           Centralised error handler
│       │   └── validate.js         JSON body parser + field checks
│       └── utils/
│           ├── respond.js          ok() · fail() · sendJson()
│           └── tokens.js           scrypt hashing · bearer tokens · IW- references
│
├── database/
│   ├── schema.sql                  Canonical 14-table schema
│   ├── seed.sql                    Human-readable seed summary
│   └── README.md                   Database design notes
│
├── docs/
│   ├── API.md                      Full API contract (request/response examples)
│   └── FEATURES.md                 Detailed feature reference
│
├── screenshots/                    15 desktop PNGs (1440×900)
│
├── tests/
│   └── run-tests.js                Live verification suite (30 checks)
│
├── web/                            Desktop dashboard SPA — no build step
│   ├── index.html                  Shell: sign-in + sidebar layout
│   ├── styles.css                  Graphite / volt / orange design system
│   └── app.js                      API client + all 15 views
│
├── .env.example                    Environment variable template
├── .gitignore                      Node.js + SQLite + OS artefacts
├── CHANGELOG.md                    Version history
├── CODE_OF_CONDUCT.md              Community standards
├── CONTRIBUTING.md                 Contribution guide + commit conventions
├── LICENSE                         MIT — © 2026 SPManchester Private Limited
├── PRD.md                          Product Requirements Document
├── README.md                       ← You are here
├── SECURITY.md                     Vulnerability disclosure policy
├── TRD.md                          Technical Requirements Document
└── VERIFICATION.md                 Live 30-check API test evidence
```

---

## 🗺 Roadmap

| Status | Feature |
|---|---|
| ✅ | Role-based auth (manager / reception / trainer) |
| ✅ | 15-view desktop dashboard |
| ✅ | Capacity-safe bookings with `IW-` references |
| ✅ | Automatic waitlist promotion |
| ✅ | Trainer clash protection |
| ✅ | Memberships with atomic plan switching |
| ✅ | Live member progress from workout log |
| ✅ | Dashboard KPIs + reports |
| ✅ | Notifications (staff + member audiences) |
| 🔜 | Docker / Docker Compose support |
| 🔜 | Email notifications via SMTP |
| 🔜 | CSV / PDF export for reports |
| 🔜 | OAuth2 / SSO staff login |
| 🔜 | Multi-gym / multi-site support |
| 🔜 | Public booking widget (embeddable) |
| 🔜 | Stripe payment integration |
| 🔜 | Mobile-responsive dashboard |
| 🔜 | Full test suite (Jest + Supertest) |

---

## 🤝 Contributing

Contributions are warmly welcomed! Please read our **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a PR.

```bash
# Fork → clone your fork
git clone https://github.com/YOUR_USERNAME/spm-saas-gym-management.git

# Create a feature branch
git checkout -b feat/your-feature-name

# Make changes · run syntax check
cd backend && node --check src/server.js

# Run the verification suite against a fresh DB
DB_PATH=/tmp/iw-test.sqlite PORT=4299 node src/server.js &
BASE=http://localhost:4299 node ../tests/run-tests.js

# Commit using conventional commits
git commit -m "feat: add email notifications for waitlist promotion"

# Push and open a PR
git push origin feat/your-feature-name
```

Please follow our [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues to [info@spmanchester.com](mailto:info@spmanchester.com) — do **not** open a public issue.

---

## 🔒 Security

Please review our [SECURITY.md](SECURITY.md) for the responsible disclosure policy.

To report a vulnerability, email **[info@spmanchester.com](mailto:info@spmanchester.com)** with the subject line `[SECURITY] spm-saas-gym-management`. We will respond within 48 hours.

---

## 📄 License

```
MIT License — Copyright (c) 2026 SPManchester Private Limited
```

See [LICENSE](LICENSE) for the full text.

---

## 🌟 Acknowledgements

| Resource | Usage |
|---|---|
| [Node.js built-in SQLite](https://nodejs.org/api/sqlite.html) | Zero-dependency embedded database |
| IronWorks Gym, Ancoats, Manchester | Domain inspiration & business rules |
| SPManchester Portfolio Series | Part 3 of 10 SaaS products in the series |

---

<div align="center">

## 🏢 About SPManchester Private Limited

**SPManchester Private Limited** is a Manchester-based full-service digital agency and software development house delivering world-class web, mobile and SaaS solutions for businesses across the UK and beyond.

| | |
|---|---|
| 🌐 **Website** | [www.spmanchester.com](https://spmanchester.com) |
| 📧 **Email** | [info@spmanchester.com](mailto:info@spmanchester.com) |
| 💼 **Portfolio** | [spmanchester.com/projects](https://spmanchester.com/projects) |
| 🐙 **GitHub** | [github.com/serviceprovidermanchester](https://github.com/serviceprovidermanchester) |
| 🔗 **LinkedIn** | [linkedin.com/company/spmanchester](https://www.linkedin.com/company/spmanchester) |

**Author:** Sayed Mudassar Akbar · SPManchester Private Limited

### Our Services
`Web Design & Development` · `Mobile App Development` · `SaaS Development` · `SEO` · `AI Solutions`

---

*If this project helped you, please ⭐ the repo — it helps other developers and businesses discover it.*

**Built with ❤️ in Manchester, UK by [SPManchester Private Limited](https://spmanchester.com)**

</div>
