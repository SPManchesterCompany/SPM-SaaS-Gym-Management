"use strict";
// Seed content — IronWorks Gym, Unit 7, Pollard Street East, Ancoats, Manchester M40 7FS.
// Class types, trainers, weekly programme and plans match the IronWorks Gym
// member app and website built by SPManchester (same business, business-side layer).
const CLASS_TYPES = [
  ["Strength Foundations", "Strength", "Barbell-first strength training built around the squat, press and deadlift.", 60, "High", 420, 16, 1],
  ["Olympic Lifting", "Strength", "Snatch and clean & jerk technique with head coach Dee. Small group, high attention.", 75, "High", 480, 6, 1],
  ["Lunch Express HIIT", "HIIT", "Thirty minutes, in and out on your lunch break.", 30, "Very High", 380, 20, 1],
  ["Engine Room Conditioning", "Conditioning", "The IronWorks signature engine builder: erg intervals, carries and sled pushes.", 45, "Very High", 520, 18, 1],
  ["Sprint Intervals", "Conditioning", "Track-style sprint work on curved treadmills plus plyometrics.", 30, "High", 410, 14, 0],
  ["Yoga for Lifters", "Mobility", "Mobility and breathwork designed for people who lift.", 60, "Low", 180, 16, 1],
  ["Mobility & Core", "Mobility", "Joint-by-joint mobility, loaded stretching and anti-rotation core work.", 45, "Moderate", 240, 16, 0],
  ["Boxing Fundamentals", "Combat", "Footwork, jab-cross mechanics, pad rounds and conditioning.", 60, "High", 540, 14, 1],
  ["Friday Fight Club", "Combat", "Technical sparring and hard pad rounds to close the week.", 60, "Very High", 580, 12, 0],
  ["Weekend Warrior WOD", "Conditioning", "A big Saturday workout-of-the-day with all coaches on the floor.", 60, "Very High", 560, 24, 1],
  ["Long Slow Strength", "Strength", "Unhurried Sunday strength: tempo work and accessories.", 75, "Moderate", 390, 12, 0],
  ["Open Mat Mobility", "Mobility", "A coach-led open mat for mobility work.", 45, "Low", 150, 10, 0],
];
const TRAINERS = [
  ["Dee Okafor", "Head Coach", "Strength & Olympic Lifting", "Dee founded the IronWorks coaching team after a decade in competitive weightlifting.", 12, 4.9, "British Weight Lifting Level 2 · UKSCA Accredited"],
  ["Marco Rossi", "Conditioning Coach", "Conditioning & HIIT", "Marco builds engines. Former semi-pro footballer turned conditioning specialist.", 9, 4.8, "Certified Conditioning Specialist · Precision Nutrition L1"],
  ["Ana Petrova", "Mobility Coach", "Mobility, Yoga & Recovery", "Ana keeps IronWorks members training for decades, not months.", 11, 5.0, "RYT-500 · FRC Mobility Specialist"],
  ["Jay Thompson", "Combat Coach", "Boxing & Combat Conditioning", "Jay boxed professionally out of Manchester before coaching.", 10, 4.9, "England Boxing Level 2 · First Aid Certified"],
];
// [weekday 0=Sun..6=Sat, startTime, classTypeName, trainerName, studio]
const WEEKLY = [
  [1, "06:30", "Strength Foundations", "Dee Okafor", "Platform Zone"], [1, "12:15", "Lunch Express HIIT", "Marco Rossi", "Engine Room"], [1, "18:00", "Olympic Lifting", "Dee Okafor", "Platform Zone"],
  [2, "07:00", "Engine Room Conditioning", "Marco Rossi", "Engine Room"], [2, "17:45", "Yoga for Lifters", "Ana Petrova", "Studio 2"], [2, "19:00", "Boxing Fundamentals", "Jay Thompson", "Combat Corner"],
  [3, "06:30", "Strength Foundations", "Dee Okafor", "Platform Zone"], [3, "12:15", "Lunch Express HIIT", "Marco Rossi", "Engine Room"], [3, "18:30", "Sprint Intervals", "Ana Petrova", "Engine Room"],
  [4, "07:00", "Olympic Lifting", "Dee Okafor", "Platform Zone"], [4, "17:45", "Mobility & Core", "Ana Petrova", "Studio 2"], [4, "19:00", "Boxing Fundamentals", "Jay Thompson", "Combat Corner"],
  [5, "06:30", "Engine Room Conditioning", "Marco Rossi", "Engine Room"], [5, "17:30", "Friday Fight Club", "Jay Thompson", "Combat Corner"],
  [6, "09:00", "Weekend Warrior WOD", "Marco Rossi", "Main Floor"], [6, "10:30", "Yoga for Lifters", "Ana Petrova", "Studio 2"],
  [0, "10:00", "Long Slow Strength", "Dee Okafor", "Platform Zone"], [0, "11:30", "Open Mat Mobility", "Ana Petrova", "Studio 2"],
];
const PLANS = [
  ["Off-Peak", 2900, "Full gym and classes outside the rush.", "Train 09:00-16:00 weekdays + all weekend|All off-peak classes included|Open gym access off-peak|Workout tracking|Cancel anytime, no contract", 0],
  ["All Access", 4200, "Unlimited classes and open gym, any time.", "Unlimited classes, every session|Open gym 05:30-23:00, every day|Class booking + waitlist priority|Workout tracking + progress reports|1 guest pass a month|Cancel anytime, no contract", 1],
  ["All Access + Coaching", 7900, "Everything in All Access plus a coach in your corner every month.", "Everything in All Access|A monthly 1-to-1 coaching session|A personal training programme, updated monthly|Nutrition check-in each month|Priority booking - 10 days ahead|Cancel anytime, no contract", 0],
];
// [fullName, email, phone, dob, goal, planName]
const MEMBERS = [
  ["Jordan Ellis", "jordan.ellis@example.co.uk", "07700 900118", "1994-03-12", "Deadlift 180 kg", "All Access"],
  ["Priya Sharma", "priya.sharma@example.co.uk", "07700 900204", "1991-07-25", "First pull-up", "All Access + Coaching"],
  ["Tom Baker", "tom.baker@example.co.uk", "07700 900317", "1988-11-02", "Engine fitness for rugby", "All Access"],
  ["Lucia Fernandez", "lucia.fernandez@example.co.uk", "07700 900429", "1996-05-19", "Boxing technique", "Off-Peak"],
  ["Marcus Webb", "marcus.webb@example.co.uk", "07700 900531", "1990-01-30", "Squat 140 kg", "All Access"],
  ["Hannah Cole", "hannah.cole@example.co.uk", "07700 900642", "1993-09-14", "Mobility and injury prevention", "Off-Peak"],
  ["Omar Farouk", "omar.farouk@example.co.uk", "07700 900755", "1985-12-08", "Olympic lifting total", "All Access + Coaching"],
  ["Ellie Grant", "ellie.grant@example.co.uk", "07700 900866", "1998-04-21", "Complete Weekend Warrior WOD Rx", "All Access"],
];
// [memberEmail, exercise, sets, reps, loadKg, durationMin, calories, daysAgo]
const WORKOUTS = [
  ["jordan.ellis@example.co.uk", "Deadlift", 5, 5, 140, 55, 420, 1], ["jordan.ellis@example.co.uk", "Back Squat", 5, 5, 100, 50, 390, 3],
  ["jordan.ellis@example.co.uk", "Bench Press", 4, 8, 70, 40, 310, 5], ["priya.sharma@example.co.uk", "Back Squat", 4, 6, 55, 45, 330, 2],
  ["priya.sharma@example.co.uk", "Romanian Deadlift", 3, 10, 60, 35, 280, 4], ["tom.baker@example.co.uk", "Sled Push", 6, 1, 120, 30, 480, 1],
  ["marcus.webb@example.co.uk", "Back Squat", 5, 3, 120, 50, 400, 2], ["omar.farouk@example.co.uk", "Clean & Jerk", 6, 2, 85, 60, 460, 1],
];
const SETTINGS = [
  ["gym_name", "IronWorks Gym"], ["gym_address", "Unit 7, Pollard Street East, Ancoats, Manchester M40 7FS"],
  ["gym_phone", "0161 496 0780"], ["gym_email", "train@ironworksgym.co.uk"], ["opening_hours", "05:30-23:00 every day"],
  ["waitlist_promotion", "automatic"], ["booking_window_days", "7"], ["cancellation_cutoff_hours", "3"],
];
module.exports = { CLASS_TYPES, TRAINERS, WEEKLY, PLANS, MEMBERS, WORKOUTS, SETTINGS };
