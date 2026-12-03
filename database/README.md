# Database — IronWorks Gym Management SaaS

SQLite (via Node's built-in `node:sqlite`), one file, created automatically at
`backend/data/ironworks-gym.sqlite` on first start (override with `DB_PATH`).

- `schema.sql` — the canonical schema: 14 tables, foreign keys on, WAL mode.
- `seed.sql` — a human-readable summary of what `backend/src/seed.js` loads
  from `backend/src/seed-data.js` (staff, catalogue, rolling 14-day programme,
  members, memberships, payments, bookings, waitlist, workouts, settings).

## Key integrity rules enforced in the API layer
- Class capacity: confirmed bookings are counted live on every booking;
  a booking beyond capacity returns `409 CLASS_FULL`.
- Waitlist promotion happens inside the cancellation transaction path —
  the queue head is promoted, booked (`source='waitlist_promotion'`) and notified.
- Trainer clash: a new session overlapping an existing session for the same
  trainer on the same date returns `409 TRAINER_CLASH`.
- Membership switch: assigning a new plan closes the previous active plan
  (`status='ended'`, `ended_at` set) in the same request and records payment.
- Progress totals are computed from `workouts` (volume = sets × reps × load_kg),
  never stored as mutable counters.
