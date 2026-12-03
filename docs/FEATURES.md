# Feature Reference — IronWorks Gym Management SaaS

> Built by **[SPManchester Private Limited](https://spmanchester.com)**

This document provides a detailed reference for every feature in the system, including the business rules enforced by the API.

---

## 🔐 Role-Based Staff Access

Three roles with strict server-side enforcement:

| Role | Credentials | Can do |
|---|---|---|
| `manager` | manager@ironworksgym.co.uk / Manage2026! | Everything: settings, refunds, class types, trainer management, notifications |
| `reception` | desk@ironworksgym.co.uk / Desk2026! | Bookings, members, memberships, scheduling, attendance, notifications |
| `trainer` | dee@ironworksgym.co.uk / Coach2026! | Read-only: programme, member list, member progress (linked to Dee Okafor) |

**Business rules enforced:**
- Attempting a forbidden action returns `403 FORBIDDEN` with the role required
- Bearer tokens expire after `TOKEN_TTL_HOURS` (default 72 h); re-login is required
- Passwords are hashed with `scrypt` using a per-user random 32-byte salt — plaintext passwords are never stored

---

## 📅 Class Programme

A rolling **14-day programme** generated from the **18-session weekly template** on every server start (and refreshed as the seed is idempotent).

| Class Type | Category | Duration | Intensity | Capacity |
|---|---|---|---|---|
| Strength Foundations | Strength | 60 min | High | 16 |
| Olympic Lifting | Strength | 75 min | High | 6 |
| Lunch Express HIIT | HIIT | 30 min | Very High | 20 |
| Engine Room Conditioning | Conditioning | 45 min | Very High | 18 |
| Sprint Intervals | Conditioning | 30 min | High | 14 |
| Yoga for Lifters | Mobility | 60 min | Low | 16 |
| Mobility & Core | Mobility | 45 min | Moderate | 16 |
| Boxing Fundamentals | Combat | 60 min | High | 14 |
| Friday Fight Club | Combat | 60 min | Very High | 12 |
| Weekend Warrior WOD | Conditioning | 60 min | Very High | 24 |
| Long Slow Strength | Strength | 75 min | Moderate | 12 |
| Open Mat Mobility | Mobility | 45 min | Low | 10 |

**Business rules enforced:**
- Booked/capacity counts are computed live on every request — never cached
- `spacesLeft` is always accurate
- `waitlistCount` is always accurate

---

## 🎟️ Bookings

Every desk booking:
1. Receives a unique `IW-XXXXXX` reference (6 hex chars from `node:crypto`, 16M combinations)
2. The reference format is **identical** to the member app — the same `IW-` reference appears in both systems
3. `source` is set to `"desk"` for bookings made by staff

**Business rules enforced:**
- `409 CLASS_FULL` — cannot book beyond the session's `capacity`
- `409 ALREADY_BOOKED` — a member cannot hold two confirmed bookings for the same session
- Counts are computed from the database on every booking attempt, not from cached values

---

## ⏳ Waitlist & Automatic Promotion

When a session is full, members can be queued. Each entry tracks `position` (1-indexed, ordered by `joined_at`).

**On cancellation of a confirmed booking:**
1. The booking is set to `status: "cancelled"`
2. The waitlist is queried for the entry with the lowest `joined_at` for that session
3. If found, it is deleted from the waitlist and a new booking is created with:
   - A fresh `IW-XXXXXX` reference
   - `source: "waitlist_promotion"`
   - `status: "confirmed"`
4. A notification is written for the promoted member: `"You are in — IW-XXXXXX"`
5. All of this happens in a single synchronous operation — no cron, no polling

---

## 🧑‍🏫 Trainer Clash Protection

When scheduling a new session, the API checks for **time-range overlap** (not just start-time collision):

```sql
SELECT cs.id FROM class_sessions cs
JOIN class_types ct ON ct.id = cs.class_type_id
WHERE cs.trainer_id = ?
  AND cs.session_date = ?
  AND cs.status = 'scheduled'
  AND time(cs.start_time, '+' || ct.duration_minutes || ' minutes') > ?
  AND time(cs.start_time) < time(?, '+' || ? || ' minutes')
```

If a clash is detected: `409 TRAINER_CLASH` with the message `"<Trainer> is already scheduled for <Class> at <Time> on <Date>."` — exact same session named.

---

## 💳 Memberships & Plans

Three plans from the member app:

| Plan | Price | Access level |
|---|---|---|
| Off-Peak | £29/mo | Gym + classes 09:00–16:00 weekdays + all weekend |
| All Access | £42/mo | Unlimited, 05:30–23:00 every day, 1 guest pass/mo |
| All Access + Coaching | £79/mo | Everything + monthly 1-to-1, personal programme, nutrition check-in |

**Business rules enforced:**
- A member can never hold two active plans simultaneously
- Switching plans: the previous `active` membership is set to `status: "ended"`, `ended_at: now()`  in the same atomic operation before the new one is created
- The switch payment is recorded automatically
- `previousClosed: 1` is returned in the response to confirm the close happened

---

## 📈 Member Progress

Progress is **always computed live** from raw `workouts` rows — no mutable counters:

| Metric | Formula |
|---|---|
| `totalSessions` | `COUNT(DISTINCT workout_date)` |
| `totalVolumeKg` | `SUM(sets * reps * load_kg)` |
| `totalMinutes` | `SUM(duration_minutes)` |
| `totalCalories` | `SUM(calories)` |
| `bestLifts` | `MAX(load_kg) GROUP BY exercise` |
| `weeklyGoalPct` | Sessions this week / goal (default 3) × 100 |

---

## 📊 Dashboard KPIs

Eight live KPIs, computed from the database on every request:

1. **Active Members** — `COUNT` from `members` where status = active
2. **Active Memberships** — `COUNT` from `memberships` where status = active
3. **Monthly Recurring Revenue** — `SUM(monthly_price_pence)` for active plans, displayed as `£X`
4. **Revenue Collected** — `SUM(amount_pence)` from `payments` where status = paid, this month
5. **Classes Today** — sessions scheduled for `date('now')` where status = scheduled
6. **Bookings Today** — bookings confirmed for today's sessions
7. **Waitlist Entries** — total active waitlist queue depth
8. **Unread Notifications** — staff audience, unread

---

> Maintained by **[SPManchester Private Limited](https://spmanchester.com)** · [info@spmanchester.com](mailto:info@spmanchester.com)
