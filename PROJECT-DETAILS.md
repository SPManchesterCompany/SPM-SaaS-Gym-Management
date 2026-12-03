# Project Details — IronWorks Gym · Member & Class Management SaaS

| Field | Detail |
|---|---|
| Portfolio service | 03 · Software Development — project #3 of 10 |
| Project name | IronWorks Gym — Member & Class Management SaaS |
| Client-type | Independent gym / fitness studio (Ancoats, Manchester) |
| Built by | SPManchester — https://spmanchester.com/ |
| Stack | Vanilla JS web dashboard · Node.js (built-ins only) · SQLite |
| Package | 48 files · 15 views · 45 API endpoints · 14 database tables · 30 live verification checks passed |
| Companion products | IronWorks Gym website (01 · Web Development) and IronWorks Gym member app (02 · Mobile App Development) — same business, same classes, plans and `IW-` references |

## Portfolio entry (for spmanchester.com/projects)

**IronWorks Gym — Member & Class Management SaaS**

The staff side of IronWorks Gym: a desktop management system that runs the class programme, bookings, waiting lists, memberships, payments and trainer schedules for a Manchester strength & combat gym.

The rules that protect the business are enforced by the system, not by memory: classes can never be oversold (a full class returns 409 and offers the waiting list), a cancelled place promotes the head of the queue automatically with notifications to both members, a coach can never be double-scheduled (409 TRAINER_CLASH), and a member can never hold two active plans — switching closes the previous plan and records the payment in the same action. Member progress is computed live from the training log.

Built as a complete product: a 15-view desktop dashboard where every screen works against the live API, a zero-dependency Node.js backend with role-based staff access (manager / reception / trainer), and a 14-table SQLite database — verified end-to-end with a 30-check live test run.

**Deliverables:** full source code (dashboard + API + database) · PRD · TRD · 15 view screenshots · live verification report

## GitHub

- Repository: [GitHub link]
- Suggested repo name: `spm-saas-gym-management`
- Suggested description: IronWorks Gym — Member & Class Management SaaS: class programme, capacity-safe bookings, automatic waitlist promotion, memberships & payments, trainer clash protection. Node.js zero-dependency backend + web dashboard, built by SPManchester.
- Topics: `saas`, `gym-management`, `nodejs`, `sqlite`, `rest-api`, `class-booking`, `waitlist`, `manchester`, `spmanchester`

## LinkedIn draft

**We built the system that runs the gym. 🏋️**

Our IronWorks Gym story now has its third layer. After the website and the member app, we've shipped the business-side SaaS the gym team actually runs on:

📅 A live class programme — 36 sessions across 12 class types, every one showing real spaces left
🎟️ Desk bookings with instant IW- references — and capacity the API refuses to oversell (a full class returns 409, never a shrug)
⏳ Waiting lists that promote automatically: cancel a place and the head of the queue is booked in and notified in the same moment
💳 Memberships that can't double up — switching plans closes the old one and records the payment in a single action
🧑‍🏫 Trainer schedules protected against double-booking (409 TRAINER_CLASH, naming the conflict)
📈 Member progress computed from real training data, and reports that answer "how is the gym doing?" in one screen

Three staff roles (manager, reception, trainer), a 15-view desktop dashboard, 45 API endpoints, 14 database tables — and a 30-check live test run proving every rule, including the messy ones.

Same business, three products: website → member app → management SaaS. That's what a full-stack partner looks like.

🔗 [GitHub link]
🌐 spmanchester.com

#SoftwareDevelopment #SaaS #Manchester #GymManagement #NodeJS #WebDevelopment #SMB #DigitalAgency

## One-line summary (for indexes and queues)

IronWorks Gym Management SaaS — 15-view staff dashboard for class programme, capacity-safe bookings, automatic waitlist promotion, memberships/payments and trainer schedules; Node.js zero-dependency backend, 45 endpoints, 14 tables, 30 live checks passed.
