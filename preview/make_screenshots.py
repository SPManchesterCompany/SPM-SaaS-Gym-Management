#!/usr/bin/env python3
"""
Renders a PNG of every view of the IronWorks Gym Management SaaS dashboard
at 1440x900 (drawn at 1x, crisp PIL rendering) into ../screenshots/.

The drawings replicate the real web dashboard (web/): dark graphite
#0B0B0E panels, volt lime #C6F232 accent, energy orange #FF6B1A, sidebar
navigation, and the same seeded copy, people, classes and prices as the
live product (backend/src/seed-data.js).
"""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1440, 900
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "screenshots")
os.makedirs(OUT, exist_ok=True)

BG = (11, 11, 14); PANEL = (21, 21, 27); PANEL2 = (28, 28, 36); SIDE = (16, 16, 20)
LINE = (42, 42, 53); TEXT = (242, 242, 240); MUTED = (154, 154, 165)
VOLT = (198, 242, 50); ORANGE = (255, 107, 26); DANGER = (255, 90, 90); WHITE = (255, 255, 255)

FD = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def F(size, bold=False): return ImageFont.truetype(FB if bold else FD, size)

def wrap(d, text, font, maxw):
    words, lines, cur = str(text).split(), [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else:
            if cur: lines.append(cur)
            cur = wd
    if cur: lines.append(cur)
    return lines

NAV = ["Dashboard", "Class Programme", "Class Detail & Bookings", "New Class", "Members",
       "Member Record", "Memberships & Payments", "Trainers & Schedules", "Member Progress",
       "Waiting Lists", "Bookings Overview", "Notifications", "Reports", "Settings"]

class Desk:
    def __init__(self, active, title):
        self.img = Image.new("RGB", (W, H), BG)
        self.d = ImageDraw.Draw(self.img)
        d = self.d
        d.rectangle([0, 0, 250, H], fill=SIDE)
        d.line([250, 0, 250, H], fill=LINE, width=1)
        d.text((22, 22), "IRON", font=F(24, True), fill=WHITE)
        w = d.textlength("IRON", font=F(24, True))
        d.text((22 + w, 22), "WORKS", font=F(24, True), fill=VOLT)
        y = 76
        for item in NAV:
            if item == active:
                d.rounded_rectangle([12, y - 4, 238, y + 26], 8, fill=PANEL2)
                d.text((24, y), item, font=F(13, True), fill=VOLT)
            else:
                d.text((24, y), item, font=F(13, True), fill=MUTED)
            y += 38
        d.text((22, H - 64), "Sarah Mitchell · manager", font=F(12), fill=MUTED)
        d.rounded_rectangle([22, H - 42, 120, H - 14], 8, outline=LINE)
        d.text((38, H - 35), "Sign out", font=F(12), fill=TEXT)
        self.x = 282; self.y = 30
        d.text((self.x, self.y), title.upper(), font=F(27, True), fill=TEXT)
        self.y += 52
    def card(self, x, y, w, h, fill=PANEL):
        self.d.rounded_rectangle([x, y, x + w, y + h], 14, fill=fill, outline=LINE)
    def kpi(self, x, y, w, value, label, color=VOLT):
        self.card(x, y, w, 94)
        self.d.text((x + 18, y + 14), str(value), font=F(30, True), fill=color)
        self.d.text((x + 18, y + 60), label.upper(), font=F(11, True), fill=MUTED)
    def table(self, x, y, w, headers, rows, colw, row_h=40):
        d = self.d
        total_h = 44 + row_h * len(rows) + 12
        self.card(x, y, w, total_h)
        cx = x + 16
        for htxt, cw in zip(headers, colw):
            d.text((cx, y + 14), htxt.upper(), font=F(11, True), fill=MUTED); cx += cw
        ry = y + 44
        for row in rows:
            d.line([x + 12, ry, x + w - 12, ry], fill=LINE, width=1)
            cx = x + 16
            for cell, cw in zip(row, colw):
                col = TEXT
                if isinstance(cell, tuple): cell, col = cell
                d.text((cx, ry + 12), str(cell), font=F(13), fill=col); cx += cw
            ry += row_h
        return y + total_h + 18
    def bar(self, x, y, w, pct, color=VOLT):
        self.d.rounded_rectangle([x, y, x + w, y + 8], 4, fill=(38, 38, 47))
        self.d.rounded_rectangle([x, y, x + int(w * pct / 100), y + 8], 4, fill=color)
    def para(self, x, y, text, size=14, color=TEXT, maxw=1050, bold=False, lh=None):
        d = self.d
        for ln in wrap(d, text, F(size, bold), maxw):
            d.text((x, y), ln, font=F(size, bold), fill=color); y += (lh or size + 7)
        return y
    def field(self, x, y, w, label, value):
        d = self.d
        d.text((x, y), label, font=F(12), fill=MUTED)
        d.rounded_rectangle([x, y + 20, x + w, y + 62], 10, fill=PANEL2, outline=LINE)
        d.text((x + 12, y + 32), value, font=F(14), fill=TEXT)
        return y + 78
    def button(self, x, y, label, primary=True, w=170):
        d = self.d
        fill = VOLT if primary else PANEL2
        d.rounded_rectangle([x, y, x + w, y + 42], 10, fill=fill, outline=LINE if not primary else VOLT)
        col = (16, 17, 4) if primary else TEXT
        tw = d.textlength(label, font=F(14, True))
        d.text((x + (w - tw) / 2, y + 12), label, font=F(14, True), fill=col)
        return y + 58
    def save(self, name):
        self.img.save(os.path.join(OUT, name)); print("wrote", name)

X = 282; CW = 1126

# 01 Sign in (full-screen, no sidebar)
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
d.rounded_rectangle([505, 150, 935, 750], 20, fill=PANEL, outline=LINE)
d.text((545, 195), "IRON", font=F(34, True), fill=WHITE); w0 = d.textlength("IRON", font=F(34, True)); d.text((545 + w0, 195), "WORKS", font=F(34, True), fill=VOLT)
y = Desk.para(Desk.__new__(Desk), 0, 0, "", 1) if False else 250
dd = Desk.__new__(Desk); dd.d = d; dd.img = img
y = dd.para(545, 248, "Member & Class Management — staff sign in", 14, MUTED)
y = dd.field(545, y + 8, 350, "Email", "manager@ironworksgym.co.uk")
y = dd.field(545, y, 350, "Password", "•••••••••••")
y = dd.button(545, y + 4, "Sign in", True, 350)
dd.para(545, y + 14, "Seeded accounts — Manager: manager@ironworksgym.co.uk / Manage2026! · Reception: desk@ironworksgym.co.uk / Desk2026! · Trainer: dee@ironworksgym.co.uk / Coach2026!", 12, MUTED, 350)
img.save(os.path.join(OUT, "01-sign-in.png")); print("wrote 01-sign-in.png")

# 02 Dashboard
s = Desk("Dashboard", "Dashboard")
vals = [("8", "Active members"), ("8", "Active memberships"), ("£426", "Monthly recurring"), ("£455", "Collected revenue"),
        ("3", "Classes today"), ("7 / 42", "Bookings today"), ("17%", "Fill today"), ("1", "On waiting lists")]
for i, (v, l) in enumerate(vals):
    s.kpi(X + (i % 4) * 284, s.y + (i // 4) * 108, 268, v, l)
s.y += 232
s.y = s.para(X, s.y, "Today's classes", 17, TEXT, bold=True)
s.table(X, s.y, CW, ["Time", "Class", "Trainer", "Booked", "Fill"], [
    ["06:30", "Strength Foundations", "Dee Okafor", "4/16", "25%"],
    ["12:15", "Lunch Express HIIT", "Marco Rossi", "3/20", "15%"],
    ["18:00", "Olympic Lifting", "Dee Okafor", ("5/6", ORANGE), "83%"],
], [110, 300, 240, 140, 200])
s.save("02-dashboard.png")

# 03 Class Programme
s = Desk("Class Programme", "Class Programme")
s.table(X, s.y, CW, ["Date", "Time", "Class", "Trainer", "Booked", "Spaces"], [
    ["Today", "18:00", "Olympic Lifting", "Dee Okafor", "5/6", ("1 left", ORANGE)],
    ["Tomorrow", "07:00", "Engine Room Conditioning", "Marco Rossi", "9/18", "9"],
    ["Tomorrow", "17:45", "Yoga for Lifters", "Ana Petrova", "6/16", "10"],
    ["Tomorrow", "19:00", "Boxing Fundamentals", "Jay Thompson", "11/14", "3"],
    ["+2 days", "06:30", "Strength Foundations", "Dee Okafor", "7/16", "9"],
    ["+2 days", "12:15", "Lunch Express HIIT", "Marco Rossi", "12/20", "8"],
    ["+3 days", "18:30", "Sprint Intervals", "Ana Petrova", ("2/2", VOLT), ("Full", DANGER)],
    ["+4 days", "09:00", "Weekend Warrior WOD", "Marco Rossi", "15/24", "9"],
], [130, 90, 320, 220, 130, 130])
s.para(X, s.y + 330, "Rolling 14-day programme · 36 sessions · generated from the 18-session weekly template. Capacity and spaces are counted live from confirmed bookings.", 13, MUTED)
s.save("03-class-programme.png")

# 04 Class Detail & Bookings
s = Desk("Class Detail & Bookings", "Class Detail & Bookings")
s.card(X, s.y, CW, 170)
yy = s.para(X + 20, s.y + 16, "Olympic Lifting — today 18:00", 20, TEXT, bold=True)
yy = s.para(X + 20, yy, "Dee Okafor · Platform Zone · 75 min · High intensity", 14, MUTED)
yy = s.para(X + 20, yy + 4, "Booked 5/6 · Spaces left 1 · Waiting list 1", 15, TEXT)
s.bar(X + 20, yy + 2, 500, 83, ORANGE)
s.y += 188
s.y = s.para(X, s.y, "Bookings", 17, TEXT, bold=True)
s.y = s.table(X, s.y, CW, ["Reference", "Member", "Status", "Source"], [
    [("IW-35DF6B", VOLT), "Jordan Ellis", "confirmed", "desk"],
    [("IW-3FA35D", VOLT), "Priya Sharma", "confirmed", "member_app"],
    [("IW-9E051D", VOLT), "Tom Baker", "confirmed", "desk"],
    [("IW-77AC10", VOLT), "Marcus Webb", "confirmed", "desk"],
    [("IW-C41B8E", VOLT), "Omar Farouk", "confirmed", "member_app"],
], [180, 300, 220, 260])
s.para(X, s.y, "Waiting list — #1 Hannah Cole (promoted automatically when a place frees up)", 14, ORANGE)
s.save("04-class-detail-bookings.png")

# 05 New Class
s = Desk("New Class", "New Class")
s.card(X, s.y, 560, 470)
yy = s.para(X + 20, s.y + 16, "Schedule a new class session", 17, TEXT, bold=True)
yy = s.field(X + 20, yy + 6, 520, "Class type", "Sprint Intervals (30 min, cap 14)")
yy = s.field(X + 20, yy, 520, "Trainer", "Marco Rossi — Conditioning & HIIT")
yy = s.field(X + 20, yy, 250, "Date", "2026-11-14"); s.field(X + 310, yy - 78, 230, "Start time", "20:30")
yy = s.field(X + 20, yy, 520, "Studio", "Engine Room")
s.button(X + 20, yy + 2, "Schedule class", True, 220)
s.x2 = s.para(880, s.y + 16, "Trainer clashes are refused by the API with 409 TRAINER_CLASH — a coach can never be double-scheduled.", 14, ORANGE, 480)
s.para(880, s.y + 120, "12 class types across Strength, HIIT, Conditioning, Mobility and Combat, each with its own duration, intensity and default capacity.", 14, MUTED, 480)
s.save("05-new-class.png")

# 06 Members
s = Desk("Members", "Members")
s.table(X, s.y, CW, ["Name", "Email", "Plan", "Upcoming", "Status"], [
    ["Ellie Grant", "ellie.grant@example.co.uk", "All Access · £42/mo", "2", ("active", VOLT)],
    ["Hannah Cole", "hannah.cole@example.co.uk", "Off-Peak · £29/mo", "1", ("active", VOLT)],
    ["Jordan Ellis", "jordan.ellis@example.co.uk", "All Access · £42/mo", "3", ("active", VOLT)],
    ["Lucia Fernandez", "lucia.fernandez@example.co.uk", "Off-Peak · £29/mo", "1", ("active", VOLT)],
    ["Marcus Webb", "marcus.webb@example.co.uk", "All Access · £42/mo", "2", ("active", VOLT)],
    ["Omar Farouk", "omar.farouk@example.co.uk", "All Access + Coaching · £79/mo", "4", ("active", VOLT)],
    ["Priya Sharma", "priya.sharma@example.co.uk", "All Access + Coaching · £79/mo", "3", ("active", VOLT)],
    ["Tom Baker", "tom.baker@example.co.uk", "All Access · £42/mo", "2", ("active", VOLT)],
], [220, 330, 300, 120, 120])
s.save("06-members.png")

# 07 Member Record
s = Desk("Member Record", "Member Record")
s.card(X, s.y, CW, 118)
yy = s.para(X + 20, s.y + 14, "Jordan Ellis", 20, TEXT, bold=True)
yy = s.para(X + 20, yy, "jordan.ellis@example.co.uk · 07700 900118 · Goal: Deadlift 180 kg", 14, MUTED)
s.para(X + 20, yy, "Plan: All Access (£42/month) · Status active", 14, VOLT)
s.y += 136
for i, (v, l) in enumerate([("3", "Workouts"), ("3,500 kg", "Volume lifted"), ("145", "Minutes"), ("3", "Class bookings")]):
    s.kpi(X + i * 284, s.y, 268, v, l)
s.y += 112
s.y = s.para(X, s.y, "Recent workouts", 17, TEXT, bold=True)
s.table(X, s.y, CW, ["Date", "Exercise", "Sets × Reps", "Load", "Volume"], [
    ["Yesterday", "Deadlift", "5 × 5", "140 kg", "3,500 kg"],
    ["3 days ago", "Back Squat", "5 × 5", "100 kg", "2,500 kg"],
    ["5 days ago", "Bench Press", "4 × 8", "70 kg", "2,240 kg"],
], [160, 300, 200, 160, 200])
s.save("07-member-record.png")

# 08 Memberships & Payments
s = Desk("Memberships & Payments", "Memberships & Payments")
plans = [("Off-Peak", "£29", "2 active members", "Train 09:00–16:00 weekdays + all weekend"),
         ("All Access", "£42", "4 active members", "Unlimited classes · open gym 05:30–23:00"),
         ("All Access + Coaching", "£79", "2 active members", "Everything in All Access + monthly 1-to-1")]
for i, (n, p, a, desc) in enumerate(plans):
    x = X + i * 384; s.card(x, s.y, 368, 150)
    s.para(x + 18, s.y + 14, n, 16, TEXT, bold=True, maxw=330)
    s.d.text((x + 18, s.y + 44), p, font=F(30, True), fill=VOLT); s.d.text((x + 18 + s.d.textlength(p, font=F(30, True)), s.y + 58), "/month", font=F(13), fill=MUTED)
    s.para(x + 18, s.y + 88, a + " · " + desc, 12, MUTED, 330)
s.y += 168
s.y = s.para(X, s.y, "Payments — collected £455", 17, TEXT, bold=True)
s.table(X, s.y, CW, ["Member", "Amount", "Method", "Status", "Note"], [
    ["Jordan Ellis", "£42", "card", ("paid", VOLT), "Monthly membership payment"],
    ["Priya Sharma", "£79", "card", ("paid", VOLT), "Monthly membership payment"],
    ["Verify Alpha", "£42", "card", ("paid", VOLT), "Plan switch to All Access"],
    ["Verify Alpha", "£29", "card", ("paid", VOLT), "Joined plan Off-Peak"],
], [240, 120, 120, 130, 380])
s.para(X, s.y + 290, "Switching a plan closes the member's previous plan automatically and records the new payment in the same request.", 13, MUTED)
s.save("08-memberships-payments.png")

# 09 Trainers & Schedules
s = Desk("Trainers & Schedules", "Trainers & Schedules")
trainers = [("Dee Okafor — Head Coach", "Strength & Olympic Lifting · 12 yrs · ★ 4.9 · 5 classes this week", "Today 06:30 Strength Foundations · Today 18:00 Olympic Lifting"),
            ("Marco Rossi — Conditioning Coach", "Conditioning & HIIT · 9 yrs · ★ 4.8 · 5 classes this week", "Today 12:15 Lunch Express HIIT · Tomorrow 07:00 Engine Room"),
            ("Ana Petrova — Mobility Coach", "Mobility, Yoga & Recovery · 11 yrs · ★ 5.0 · 4 classes this week", "Tomorrow 17:45 Yoga for Lifters · +2 days 18:30 Sprint Intervals"),
            ("Jay Thompson — Combat Coach", "Boxing & Combat Conditioning · 10 yrs · ★ 4.9 · 3 classes this week", "Tomorrow 19:00 Boxing Fundamentals · Friday 17:30 Fight Club")]
for i, (n, meta, sched) in enumerate(trainers):
    x = X + (i % 2) * 571; y = s.y + (i // 2) * 190
    s.card(x, y, 555, 174); s.para(x + 18, y + 14, n, 16, TEXT, bold=True, maxw=520)
    yy = s.para(x + 18, y + 48, meta, 13, VOLT, 520); s.para(x + 18, yy + 6, sched, 13, MUTED, 520)
s.save("09-trainers-schedules.png")

# 10 Member Progress
s = Desk("Member Progress", "Member Progress")
s.table(X, s.y, CW, ["Member", "Workouts", "This week", "Goal", "Minutes", "Volume", "Best lift"], [
    ["Jordan Ellis", "3", "2", "50%", "145", "8,240 kg", "Deadlift 140 kg"],
    ["Priya Sharma", "2", "1", "25%", "80", "2,970 kg", "Back Squat 55 kg"],
    ["Tom Baker", "1", "1", "25%", "30", "720 kg", "Sled Push 120 kg"],
    ["Marcus Webb", "1", "1", "25%", "50", "1,800 kg", "Back Squat 120 kg"],
    ["Omar Farouk", "1", "1", "25%", "60", "1,020 kg", "Clean & Jerk 85 kg"],
    ["Verify Alpha", "2", "2", "50%", "90", "4,100 kg", "Deadlift 100 kg"],
], [210, 120, 110, 90, 110, 150, 240])
s.para(X, s.y + 330, "Totals are computed live from the workout log — volume = sets × reps × load. Weekly goal: 4 sessions.", 13, MUTED)
s.save("10-member-progress.png")

# 11 Waiting Lists
s = Desk("Waiting Lists", "Waiting Lists")
s.table(X, s.y, CW, ["Class", "When", "Position", "Member", "Joined"], [
    ["Olympic Lifting", "Today 18:00", "#1", "Hannah Cole", "Today 09:14"],
    ["Sprint Intervals", "+3 days 20:30", "#1", "Verify Charlie", "Just now"],
], [300, 200, 120, 260, 200])
s.card(X, s.y + 150, CW, 92)
s.para(X + 20, s.y + 166, "Promotion is automatic: cancelling a confirmed booking promotes the head of that class's queue in the same request, creates their booking (source: waitlist_promotion) and notifies both members. No place is ever wasted.", 14, ORANGE, 1080)
s.save("11-waiting-lists.png")

# 12 Bookings Overview
s = Desk("Bookings Overview", "Bookings Overview")
s.table(X, s.y, CW, ["Reference", "Member", "Class", "When", "Status", "Source"], [
    [("IW-E0596C", VOLT), "Verify Charlie", "Sprint Intervals", "+3 days 20:30", ("confirmed", VOLT), "waitlist_promotion"],
    [("IW-3FA35D", VOLT), "Verify Bravo", "Sprint Intervals", "+3 days 20:30", ("confirmed", VOLT), "desk"],
    [("IW-35DF6B", VOLT), "Verify Alpha", "Sprint Intervals", "+3 days 20:30", ("cancelled", DANGER), "desk"],
    [("IW-35DF6B", VOLT), "Jordan Ellis", "Olympic Lifting", "Today 18:00", ("confirmed", VOLT), "desk"],
    [("IW-77AC10", VOLT), "Marcus Webb", "Olympic Lifting", "Today 18:00", ("confirmed", VOLT), "desk"],
    [("IW-C41B8E", VOLT), "Omar Farouk", "Olympic Lifting", "Today 18:00", ("confirmed", VOLT), "member_app"],
], [150, 190, 230, 170, 150, 190])
s.save("12-bookings-overview.png")

# 13 Notifications
s = Desk("Notifications", "Notifications")
notes = [("You are in — IW-E0596C", "member · Verify Charlie · waitlist_promotion", "A place freed up and you have been promoted from the waiting list. Your booking reference is IW-E0596C.", ORANGE),
         ("Booking cancelled — IW-35DF6B", "member · Verify Alpha · cancellation", "Booking IW-35DF6B has been cancelled and the place released.", TEXT),
         ("Olympic Lifting is nearly full", "staff · operations", "5 of 6 places booked on the next session, with 1 member on the waiting list.", TEXT),
         ("Membership active — All Access", "member · Verify Alpha · membership", "Your All Access membership (£42/month) is now active. Cancel anytime, no contract.", TEXT)]
y = s.y
for title, meta, body, col in notes:
    s.card(X, y, CW, 104); yy = s.para(X + 20, y + 12, title, 15, col, bold=True)
    yy = s.para(X + 20, yy, body, 13, MUTED, 1080); s.para(X + 20, yy, meta, 12, MUTED)
    y += 118
s.save("13-notifications.png")

# 14 Reports
s = Desk("Reports", "Reports")
for i, (v, l) in enumerate([("36", "Upcoming sessions"), ("14 / 554", "Upcoming booked"), ("3%", "Fill rate"), ("1", "Waitlist promotions")]):
    s.kpi(X + i * 284, s.y, 268, v, l)
s.y += 112
s.y = s.para(X, s.y, "Revenue by plan", 17, TEXT, bold=True)
s.y = s.table(X, s.y, CW, ["Plan", "Members", "Monthly recurring"], [
    ["Off-Peak", "2", "£58"], ["All Access", "5", "£210"], ["All Access + Coaching", "2", "£158"],
], [400, 200, 260])
s.para(X, s.y, "Bookings by class — Olympic Lifting 5 · Sprint Intervals 3 · Strength Foundations 0 (new programme). No-shows tracked per booking.", 13, MUTED)
s.save("14-reports.png")

# 15 Settings
s = Desk("Settings", "Settings")
s.card(X, s.y, 640, 560)
yy = s.para(X + 20, s.y + 16, "Gym settings", 17, TEXT, bold=True)
yy = s.field(X + 20, yy + 6, 600, "Gym name", "IronWorks Gym")
yy = s.field(X + 20, yy, 600, "Address", "Unit 7, Pollard Street East, Ancoats, Manchester M40 7FS")
yy = s.field(X + 20, yy, 290, "Phone", "0161 496 0780"); s.field(X + 330, yy - 78, 290, "Email", "train@ironworksgym.co.uk")
yy = s.field(X + 20, yy, 290, "Opening hours", "05:30–23:00 every day"); s.field(X + 330, yy - 78, 290, "Waitlist promotion", "automatic")
yy = s.field(X + 20, yy, 290, "Booking window (days)", "7"); s.field(X + 330, yy - 78, 290, "Cancellation cutoff (hours)", "3")
s.button(X + 20, yy + 2, "Save settings", True, 200)
s.para(970, s.y + 16, "Only managers can save settings (API-enforced: trainers and reception receive 403 FORBIDDEN). Signed in as Sarah Mitchell (manager).", 14, MUTED, 420)
s.save("15-settings.png")

print("Done: 15 screenshots in", OUT)
