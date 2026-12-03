# Verification Report — IronWorks Gym Management SaaS

| Field | Detail |
|---|---|
| Project | IronWorks Gym — Member & Class Management SaaS (`spm-saas-gym-management`) |
| Verified | 11 November 2026 |
| Verified by | SPManchester — Software Development |
| Backend runtime | Node.js v24.22.1, built-in modules only (`node:http`, `node:sqlite`, `node:crypto`) — zero npm installs |
| Method | Fresh database → server started → the suite in `tests/run-tests.js` exercised every core rule over HTTP (real output below); dashboard also served and checked over HTTP |

## Backend syntax check
`node --check` was run on all 18 backend JavaScript files
(`src/server.js`, `src/app.js`, `src/db.js`, `src/seed.js`, `src/seed-data.js`,
3 middleware, 8 route modules, 2 utils) — **all passed**. `web/app.js` also passes `node --check`.

## Web serving check (real output)
```text
GET /            -> 200 text/html; charset=utf-8
GET /styles.css  -> 200
GET /app.js      -> 200
GET /api/v1/dashboard (reception token) -> {"ok":true,"data":{"dashboard":{"activeMembers":8,"activeMemberships":8,"monthlyRecurringGbp":"£384","revenueCollectedGbp":"£384","classesToday":3,...}}}
```

## Live API test run — 30 checks, all passed (real output)

```text
PASS  Health check — {"service":"ironworks-gym-management-api","status":"healthy","members":8,"sessions":36,"time":"2026-11-11T15:47:53.832Z"}
PASS  Manager login
PASS  Reception login
PASS  Trainer login (role=trainer)
PASS  Wrong password -> 401 — INVALID_CREDENTIALS
PASS  No token -> 401
PASS  Trainer cannot save settings -> 403 FORBIDDEN — FORBIDDEN
PASS  3 test members created — ids 9,10,11
PASS  Create capacity-2 session — Sprint Intervals cap 2
PASS  Book member A — IW-35DF6B
PASS  Book member B (last place) — IW-3FA35D
PASS  Session now full (0 spaces) — booked 2/2
PASS  Next booking -> 409 CLASS_FULL — 409 CLASS_FULL
PASS  Duplicate booking -> 409 ALREADY_BOOKED — ALREADY_BOOKED
PASS  Member C joins waitlist at position 1 — position 1
PASS  Cancel A -> waitlist head auto-promoted — promoted ref IW-E0596C
PASS  Session full again after promotion, waitlist empty — booked 2, waitlist 0
PASS  Promotion notification written for member C — You are in — IW-E0596C
PASS  Member A joins Off-Peak (£29) — £29
PASS  Member A switches to All Access — previous closed — previousClosed=1
PASS  Exactly 1 active + 1 ended membership for A — active=All Access ended=Off-Peak
PASS  Both switch payments recorded (£71 total) — £71
PASS  Trainer double-scheduled -> 409 TRAINER_CLASH — 409 TRAINER_CLASH — Marco Rossi is already scheduled for Sprint Intervals at 20:30 on 2026-11-14.
PASS  Same slot with a free trainer succeeds — Dee Okafor
PASS  Log workout 5x5 @100kg — volume 2500 kg
PASS  Log workout 4x5 @80kg
PASS  Progress totals computed (2 sessions, 4100 kg, 90 min, 720 kcal) — {"sessions":2,"volumeKg":4100,"minutes":90,"calories":720}
PASS  Best lifts computed — [{"exercise":"Deadlift","bestLoadKg":100,"entries":1},{"exercise":"Back Squat","bestLoadKg":80,"entries":1}]
PASS  Dashboard aggregates — members 11, MRR £426
PASS  Reports aggregates — promotions 1

RESULT: 30 passed, 0 failed · promoted booking reference: IW-E0596C
```

## What the run proves, rule by rule

| Rule (PRD) | Evidence above |
|---|---|
| FR-01/02 Roles & auth | Three role logins succeed; wrong password 401; no token 401; trainer writing settings gets **403 FORBIDDEN** |
| FR-05/06 Booking + capacity | Member A booked (`IW-35DF6B`), member B took the **last place** (`IW-3FA35D`), session showed 2/2 with 0 spaces, next booking refused **409 CLASS_FULL**, repeat booking refused **409 ALREADY_BOOKED** |
| FR-07/08 Waitlist + promotion | Member C joined at **position 1**; cancelling A's booking **auto-promoted C in the same request** — new booking `IW-E0596C` with source `waitlist_promotion`, session full again, waitlist empty, and a promotion notification ("You are in — IW-E0596C") written for C |
| FR-11/12 Plan switch | A joined Off-Peak (£29), then switched to All Access: API reported `previousClosed=1`; afterwards exactly **1 active (All Access) + 1 ended (Off-Peak)** membership and **£71** of recorded payments |
| FR-09 Trainer clash | Scheduling Marco Rossi at 20:45 over his 20:30–21:00 Sprint Intervals session returned **409 TRAINER_CLASH** naming the conflict; the same slot with Dee Okafor (free) succeeded |
| FR-14 Progress | Two logged workouts (5×5 @ 100 kg = 2,500 kg; 4×5 @ 80 kg = 1,600 kg) produced computed totals of **2 sessions, 4,100 kg volume, 90 minutes, 720 kcal** and correct best lifts |

## Reproduce it

```bash
cd backend
DB_PATH=/tmp/iw-verify.sqlite PORT=4199 node src/server.js &
BASE=http://localhost:4199 node ../tests/run-tests.js   # expect: 30 passed, 0 failed
```
