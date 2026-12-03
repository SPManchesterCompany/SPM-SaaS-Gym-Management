# Product Requirements Document (PRD) — IronWorks Gym Management SaaS

| Field | Detail |
|---|---|
| Project | **IronWorks Gym — Member & Class Management SaaS** (business-side system for a strength, conditioning & combat gym, Ancoats, Manchester) |
| Document | Product Requirements Document (PRD), version 1.0 |
| Date | 11 November 2026 |
| Prepared by | SPManchester — Software Development (https://spmanchester.com/) |
| Portfolio service | 03 · Software Development (project #3 of 10, folder `spm-saas-gym-management`) |
| Status | Complete product — built, verified against its live backend, and packaged for portfolio, GitHub and client-pitch use |
| Companion documents | TRD.md (how it is built, A–Z) · README.md (presentation & setup) · PROJECT-DETAILS.md (portfolio & LinkedIn copy) · VERIFICATION.md (live test evidence) |
| Companion product | The IronWorks Gym member app (02 · Mobile App Development, project #3) — same 12 class types, 18-session weekly programme, 4 trainers, 3 plans (£29/£42/£79), capacities and `IW-` booking references; this SaaS is the staff side of that same business |

## 1. Executive summary

A complete management system for an independent gym's team: a desktop dashboard where managers, reception staff and trainers run the class programme, bookings, waiting lists, memberships, payments, trainer schedules and member progress — all against a real backend API and database included in this repository. The rules that protect the business (capacity, waitlist order, trainer availability, one active plan per member) are enforced by the API on every request, not by staff remembering them.

**Pitch in one line:** The member app fills the classes; this system is how the gym runs them — no oversold session, no wasted place, no double-booked coach.

## 2. The market problem

Independent gyms run the business side on paper, spreadsheets and group chats:

1. **The programme lives in someone's head.** Sessions are added, moved and cancelled informally; the timetable the members see and the one the coaches work to drift apart.
2. **Popular classes oversell or waste places.** Without live capacity, a class is either chaotic at the door or half-empty because cancellations never reach the people waiting.
3. **Waiting lists are a notebook.** When a place frees up, whoever shouts first gets it — if anyone gets it at all.
4. **Coaches get double-scheduled.** Two classes, one trainer, same hour — discovered when both rooms fill up.
5. **Memberships and money are opaque.** Who is on which plan, who has paid, what the monthly recurring revenue is — answering takes an evening with a spreadsheet.
6. **Progress is invisible to the business.** The gym cannot see who is training, who is stalling, or who is about to churn.

### 2.1 Why now
- Members already book through the companion app and expect the gym's side to be just as live; a paper back office is now the weakest link.
- The product is designed to 2026 expectations (live capacity, automatic promotion, role-based access, computed reporting) so it stays pitchable through 2028.
- For SPManchester this is portfolio proof #3 for the Software Development service: complete source code (web dashboard + backend + database), a screenshot of every view, this PRD, its TRD, and recorded live verification.

## 3. Product vision & goals

**Vision:** Everything the gym team does at a desk — programme a class, book a member in, work the waiting list, switch a plan, check a coach's week, read the month's numbers — takes under a minute, and the system's rules make the classic mistakes impossible.

| # | Goal | Why it matters |
|---|---|---|
| G1 | Make the programme the single source of truth | Staff and members see the same sessions, capacities and spaces |
| G2 | Never oversell, never waste a place | Capacity enforced server-side; freed places promote the queue head instantly |
| G3 | Protect trainer time | Clash detection makes double-scheduling impossible at the point of entry |
| G4 | Make membership money legible | One active plan per member, every payment recorded, MRR always one glance away |
| G5 | Give each role exactly its tools | Managers, reception and trainers sign in to the same system with enforced permissions |

## 4. Success metrics (live-use targets)

| Metric | Target |
|---|---|
| Classes oversold | 0 (structurally impossible — API-enforced) |
| Freed places on full classes re-filled via waitlist | ≥ 80% |
| Trainer double-bookings | 0 (structurally impossible — API-enforced) |
| Members holding more than one active plan | 0 (structurally impossible — API-enforced) |
| Time to book a member in at the desk | ≤ 30 seconds |
| Monthly reporting effort | From an evening of spreadsheets to opening the Reports view |

## 5. Target users

### 5.1 Gym manager (Sarah)
- **Goal:** The whole operation in one glance — fill rates, revenue, who is coaching what.
- **Pain today:** Numbers live in three spreadsheets and a notebook.
- **Journey:** Signs in → Dashboard KPIs → Reports for revenue by plan → schedules next week's extra session in New Class.

### 5.2 Reception / front desk
- **Goal:** Book people in, work the phones, never say "let me check the book".
- **Pain today:** The paper diary is the only copy and it is always at the other end of the gym.
- **Journey:** Member calls → Class Detail → book in (reference read back) → full class? join the waiting list and explain the automatic promotion.

### 5.3 Trainer / coach (Dee)
- **Goal:** See my week, my class lists, my members' progress — nothing else.
- **Pain today:** Finds out about a schedule change from a member.
- **Journey:** Signs in (trainer role) → Trainers & Schedules for the week → Member Progress before a coaching session.

### 5.4 Member (secondary, served indirectly)
- Served by the API's records: their app bookings, waitlist promotions, plan state and progress are the same data the team sees here.

## 6. Scope

### 6.1 In scope — as built (v1.0)
- Staff accounts: three seeded roles (manager / reception / trainer), sign-in/out, expiring sessions, role guards enforced by the API on every route.
- Class catalogue: 12 class types in 5 categories with duration, intensity, calorie estimate and default capacity; managers can add types.
- Programme: rolling 14-day schedule generated from the weekly template (18 sessions/week); list with live booked/capacity, spaces and waitlist depth; session detail with full booking and waitlist lists; schedule a new session (with trainer-clash protection and optional capacity override); cancel a session.
- Bookings: create at the desk (or record app source), list/filter, detail, cancel (with automatic waitlist promotion), attendance marking (attended / no-show).
- Waiting lists: join (only when a class is genuinely full), queue positions, list across sessions, remove.
- Members: add, search, list with active plan and upcoming bookings, full member record (plan, bookings, progress snapshot), profile/status edits.
- Memberships & payments: 3 plans with benefits and active-member counts; join/switch (previous plan closed automatically, payment recorded), cancel; payment list with totals and manager-only refunds.
- Trainers: profiles with specialism, certifications, experience, rating, classes this week and upcoming schedule; managers can add trainers.
- Progress: per-member and gym-wide totals computed from the workout log (sessions, minutes, calories, volume, best lifts, weekly goal), plus workout logging at the desk.
- Notifications: staff and member audiences with unread tracking, mark-read / mark-all-read, desk announcements.
- Reports: upcoming sessions/capacity/booked and fill %, waitlist promotions, no-shows, bookings by class, revenue/MRR by plan.
- Settings: gym name, address, phone, email, opening hours, waitlist policy, booking window, cancellation cutoff — manager-only writes.
- Dashboard: 8 live KPIs and today's classes with fill bars.

### 6.2 Out of scope (deliberately, v1.0)
- Direct Debit collection and payment-gateway processing (payments are recorded; collection stays with the gym's existing provider).
- Entry-gate access control / QR check-in (booking references are checked at reception; gate integration is roadmap R3).
- Payroll, accounting exports and multi-site management.
- Member-facing features (those live in the companion member app).

### 6.3 Accessibility & content requirements
- Desktop-first dashboard at 1440×900 and above, collapsing gracefully on smaller screens; volt on graphite pairs exceed WCAG AA contrast for headings and controls; status is never carried by colour alone — every badge is labelled in text.
- Prices, capacities and rules are stated in plain English where the decision is made. Voice: direct, Mancunian, zero jargon.

## 7. Functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | Staff sign-in & roles | Valid credentials start a session carrying the user's role; wrong credentials return one generic 401; unauthenticated calls return 401 |
| FR-02 | Role enforcement | Trainer role cannot save settings, create class types/trainers or refund (403 FORBIDDEN); manager can; reception sits between (operations yes, settings/refunds no) |
| FR-03 | Live programme | Sessions for the next 14 days show class, trainer, studio, booked/capacity, spaces left, waitlist count; filters by date and trainer work |
| FR-04 | Session detail | Shows the full booking list (references, status, source) and the waitlist in queue order |
| FR-05 | Desk booking | Creating a booking returns a unique `IW-` reference and writes a confirmation notification to the member |
| FR-06 | Capacity enforcement | Booking the last place succeeds; the next booking returns `409 CLASS_FULL`; booking the same member twice returns `409 ALREADY_BOOKED` |
| FR-07 | Waitlist join | Joining a full class returns queue position 1 for the first member; joining a class with spaces returns `409 SPACES_AVAILABLE`; double-joining is refused |
| FR-08 | Automatic promotion | Cancelling a confirmed booking on a full session promotes the queue head in the same request: booking created with source `waitlist_promotion`, waitlist row removed, both members notified |
| FR-09 | Trainer clash protection | Scheduling a session overlapping an existing session for the same trainer/date returns `409 TRAINER_CLASH` naming the conflict; the same slot with a free trainer succeeds |
| FR-10 | Members | Add/list/search/record all work; the record shows the active plan, bookings and progress snapshot from live data |
| FR-11 | Plan switch | Assigning a new plan closes the currently active membership (`ended` + end date), activates the new one and records its payment — verified: exactly 1 active + 1 ended afterwards |
| FR-12 | Payments | Every join/switch records a paid payment; lists show totals; refunds are manager-only and flip status to refunded |
| FR-13 | Trainers | List/detail show classes-this-week counted live and the upcoming schedule |
| FR-14 | Progress computation | Totals derive from the workout log: a 5×5 @ 100 kg entry contributes exactly 2,500 kg volume; best lifts are per-exercise maxima |
| FR-15 | Notifications | Booking, cancellation, promotion and membership events create notifications; unread counts are accurate; mark-read persists |
| FR-16 | Reports & settings | Reports aggregate the same records the views show; settings persist and are manager-writable only |

All 16 requirements are implemented and the API-side ones are evidenced in VERIFICATION.md.

## 8. User journeys (happy paths)

1. **Desk booking:** Sign in (reception) → Class Programme → session → Book a member in → reference read back to the member.
2. **Full class:** Session full → Join waiting list → position #1 → (a cancellation lands) → member promoted automatically, notification arrives, booking appears with source `waitlist_promotion`.
3. **New session:** New Class → pick type + trainer + time → clash? 409 explains the conflict → adjust → scheduled and live in the programme.
4. **Plan switch:** Memberships & Payments → pick member + new plan → Activate → previous plan closed, payment recorded, member notified.
5. **Manager's morning:** Dashboard → today's fill → Reports → revenue by plan → done in two minutes.

## 9. Content inventory (as shipped)

- Class types (12): Strength Foundations · Olympic Lifting · Lunch Express HIIT · Engine Room Conditioning · Sprint Intervals · Yoga for Lifters · Mobility & Core · Boxing Fundamentals · Friday Fight Club · Weekend Warrior WOD · Long Slow Strength · Open Mat Mobility.
- Weekly programme (18 sessions): Mon 06:30 Strength Foundations, 12:15 Lunch Express HIIT, 18:00 Olympic Lifting · Tue 07:00 Engine Room, 17:45 Yoga for Lifters, 19:00 Boxing Fundamentals · Wed 06:30 Strength Foundations, 12:15 Lunch Express HIIT, 18:30 Sprint Intervals · Thu 07:00 Olympic Lifting, 17:45 Mobility & Core, 19:00 Boxing Fundamentals · Fri 06:30 Engine Room, 17:30 Friday Fight Club · Sat 09:00 Weekend Warrior WOD, 10:30 Yoga for Lifters · Sun 10:00 Long Slow Strength, 11:30 Open Mat Mobility.
- Trainers (4): Dee Okafor (Head Coach — Strength & Olympic Lifting) · Marco Rossi (Conditioning & HIIT) · Ana Petrova (Mobility, Yoga & Recovery) · Jay Thompson (Boxing & Combat Conditioning).
- Plans (3): Off-Peak £29/mo · All Access £42/mo · All Access + Coaching £79/mo.
- Members (8 seeded): Jordan Ellis · Priya Sharma · Tom Baker · Lucia Fernandez · Marcus Webb · Hannah Cole · Omar Farouk · Ellie Grant — each with an active plan and a recorded payment.
- Gym: IronWorks Gym, Unit 7, Pollard Street East, Ancoats, Manchester M40 7FS · 0161 496 0780 · Open 05:30–23:00 every day.

## 10. Risks & mitigations

| Risk | Mitigation in the product |
|---|---|
| Oversold classes destroy trust | Capacity counted from live confirmed bookings on every booking request, server-side; full returns 409 with a waitlist path |
| Freed places wasted | Promotion happens inside the cancellation request itself — no window where a freed place sits unclaimed while a queue exists |
| Coach double-booking | Overlap check across the trainer's whole day (start + class duration) at scheduling time; 409 names the conflicting class |
| Duplicate active plans corrupt billing | Switch closes the previous plan in the same request; the data model is audited by the memberships list |
| Staff over-access | Roles enforced in middleware on every route, not hidden in the UI — a trainer's token gets 403 from settings regardless of client |
| Money formatting errors | Money stored as integer pence; GBP strings produced by the API in exactly one helper |

## 11. Roadmap

| Release | Contents |
|---|---|
| R2 | Direct Debit collection via the gym's provider, failed-payment retry queue |
| R3 | Entry-gate QR check-in from the booking reference; attendance automation |
| R4 | Multi-site support; staff rota and payroll exports |
| R5 | Churn-risk scoring from progress and attendance data; targeted win-back notifications |

## 12. Definition of done — met for v1.0
- [x] All 15 views implemented and calling the API (no static placeholder views)
- [x] Backend runs with zero installs; database seeds itself, including the rolling programme
- [x] Full rule set verified live: login/roles → schedule → book last place → 409 full → waitlist → cancel → promotion → plan switch → 409 trainer clash → computed progress (VERIFICATION.md, 30 checks)
- [x] PRD, TRD, README, PROJECT-DETAILS complete; screenshot of every view in `screenshots/`
- [x] Packaged for the SPManchester portfolio Drive folder, GitHub-ready
