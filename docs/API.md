# API Reference — IronWorks Gym Management SaaS

> **Base URL:** `http://localhost:4103/api/v1`  
> **Health:** `GET http://localhost:4103/health`  
> Built by **[SPManchester Private Limited](https://spmanchester.com)**

---

## Authentication

All endpoints except `POST /auth/login` and `GET /health` require a bearer token:

```
Authorization: Bearer <token>
```

Tokens are obtained from `POST /auth/login` and expire after `TOKEN_TTL_HOURS` (default: 72 hours).

### Role Hierarchy

| Role | Level | Access |
|---|---|---|
| `manager` | 3 | All endpoints |
| `reception` | 2 | Bookings, members, memberships, scheduling, notifications |
| `trainer` | 1 | Read-only: programme, members, progress |

---

## Response Format

All responses use a consistent envelope:

```json
// Success
{ "ok": true, "data": { ... } }

// Error
{ "ok": false, "error": { "code": "ERROR_CODE", "message": "Human-readable description" } }
```

### Common Error Codes

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing or invalid request field |
| 401 | `UNAUTHORIZED` | No token or expired token |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `FORBIDDEN` | Authenticated but insufficient role |
| 404 | `NOT_FOUND` | Resource does not exist |
| 409 | `CLASS_FULL` | Session at capacity |
| 409 | `ALREADY_BOOKED` | Member already has a confirmed booking for this session |
| 409 | `TRAINER_CLASH` | Trainer already scheduled for an overlapping session |
| 409 | `ALREADY_ON_WAITLIST` | Member already queued for this session |

---

## Endpoints

### Health

#### `GET /health`

No authentication required.

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "service": "ironworks-gym-management-api",
    "status": "healthy",
    "members": 8,
    "sessions": 36,
    "time": "2026-11-11T15:47:53.832Z"
  }
}
```

---

### Auth & Staff

#### `POST /api/v1/auth/login`

**Request body:**
```json
{ "email": "manager@ironworksgym.co.uk", "password": "Manage2026!" }
```

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "token": "abc123...",
    "user": { "id": 1, "fullName": "Sarah Mitchell", "email": "manager@ironworksgym.co.uk", "role": "manager" }
  }
}
```

**Response 401 (wrong password):**
```json
{ "ok": false, "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid email or password." } }
```

---

#### `GET /api/v1/auth/me` · Any role

**Response 200:**
```json
{
  "ok": true,
  "data": { "user": { "id": 1, "fullName": "Sarah Mitchell", "role": "manager" } }
}
```

---

#### `POST /api/v1/auth/logout` · Any role

**Response 200:**
```json
{ "ok": true, "data": { "message": "Logged out." } }
```

---

#### `GET /api/v1/staff` · Manager only

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "staff": [
      { "id": 1, "fullName": "Sarah Mitchell", "email": "manager@ironworksgym.co.uk", "role": "manager", "trainerId": null }
    ]
  }
}
```

---

### Classes & Programme

#### `GET /api/v1/sessions` · Any role

Query params: `date` (YYYY-MM-DD), `classTypeId`, `trainerId`

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "sessions": [
      {
        "id": 1, "className": "Strength Foundations", "category": "Strength",
        "trainerName": "Dee Okafor", "sessionDate": "2026-11-11",
        "startTime": "06:30", "endTime": "07:30", "studio": "Platform Zone",
        "capacity": 16, "booked": 5, "spacesLeft": 11, "waitlistCount": 0
      }
    ]
  }
}
```

---

#### `POST /api/v1/sessions` · Manager / Reception

**Request body:**
```json
{
  "classTypeId": 5,
  "trainerId": 2,
  "date": "2026-11-14",
  "startTime": "20:30",
  "studio": "Engine Room",
  "capacity": 2
}
```

**Response 201:**
```json
{ "ok": true, "data": { "session": { "id": 37, "className": "Sprint Intervals", "capacity": 2, ... } } }
```

**Response 409 (clash):**
```json
{
  "ok": false,
  "error": {
    "code": "TRAINER_CLASH",
    "message": "Marco Rossi is already scheduled for Sprint Intervals at 20:30 on 2026-11-14."
  }
}
```

---

### Bookings

#### `POST /api/v1/bookings` · Reception+

**Request body:**
```json
{ "memberId": 9, "sessionId": 37 }
```

**Response 201:**
```json
{
  "ok": true,
  "data": {
    "booking": {
      "id": 42, "reference": "IW-35DF6B",
      "memberId": 9, "sessionId": 37,
      "status": "confirmed", "source": "desk",
      "createdAt": "2026-11-11T15:47:53.832Z"
    }
  }
}
```

**Response 409 (full):**
```json
{ "ok": false, "error": { "code": "CLASS_FULL", "message": "This session is full. Use the waitlist." } }
```

---

#### `PATCH /api/v1/bookings/:id/cancel` · Reception+

Cancels the booking. If a waitlist entry exists, **automatically promotes the head of the queue** in the same operation.

**Response 200 (with promotion):**
```json
{
  "ok": true,
  "data": {
    "booking": { "id": 42, "status": "cancelled" },
    "promoted": {
      "id": 43, "reference": "IW-E0596C",
      "memberId": 11, "source": "waitlist_promotion", "status": "confirmed"
    }
  }
}
```

**Response 200 (no waitlist):**
```json
{
  "ok": true,
  "data": { "booking": { "id": 42, "status": "cancelled" }, "promoted": null }
}
```

---

#### `PATCH /api/v1/bookings/:id/attendance` · Reception+

**Request body:**
```json
{ "attended": true }
```

---

### Memberships & Payments

#### `POST /api/v1/memberships` · Reception+

Joins a plan. If the member already has an active plan, **closes it atomically** before creating the new one.

**Request body:**
```json
{ "memberId": 9, "planId": 1 }
```

**Response 201 (new join):**
```json
{
  "ok": true,
  "data": {
    "membership": { "id": 5, "planId": 1, "status": "active", "previousClosed": 0 },
    "payment": { "id": 10, "amountGbp": "£29", "status": "paid" }
  }
}
```

**Response 201 (plan switch):**
```json
{
  "ok": true,
  "data": {
    "membership": { "id": 6, "planId": 2, "status": "active", "previousClosed": 1 },
    "payment": { "id": 11, "amountGbp": "£42", "status": "paid" }
  }
}
```

---

### Member Progress

#### `GET /api/v1/members/:id/progress` · Any role

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "progress": {
      "totalSessions": 2,
      "totalVolumeKg": 4100,
      "totalMinutes": 90,
      "totalCalories": 720,
      "weeklyGoalPct": 67,
      "bestLifts": [
        { "exercise": "Deadlift", "bestLoadKg": 100, "entries": 1 },
        { "exercise": "Back Squat", "bestLoadKg": 80, "entries": 1 }
      ]
    }
  }
}
```

#### `POST /api/v1/members/:id/workouts` · Reception+

**Request body:**
```json
{
  "exercise": "Deadlift",
  "sets": 5, "reps": 5, "loadKg": 100,
  "durationMinutes": 50, "calories": 400
}
```

---

### Dashboard & Reports

#### `GET /api/v1/dashboard` · Any role

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "dashboard": {
      "activeMembers": 11,
      "activeMemberships": 11,
      "monthlyRecurringGbp": "£426",
      "revenueCollectedGbp": "£426",
      "classesToday": 3,
      "bookingsToday": 5,
      "waitlistEntries": 0,
      "unreadNotifications": 2
    }
  }
}
```

#### `GET /api/v1/reports` · Manager

**Response 200:**
```json
{
  "ok": true,
  "data": {
    "reports": {
      "upcomingFillRate": [ { "sessionId": 1, "className": "...", "fillPct": 85 } ],
      "bookingsByClass": [ { "className": "...", "bookings": 24 } ],
      "waitlistPromotions": 1,
      "revenueByPlan": [ { "planName": "All Access", "totalGbp": "£252" } ],
      "monthlyRecurringGbp": "£426"
    }
  }
}
```

---

> Full TRD with every field documented: [TRD.md](../TRD.md)  
> Maintained by **[SPManchester Private Limited](https://spmanchester.com)** · [info@spmanchester.com](mailto:info@spmanchester.com)
