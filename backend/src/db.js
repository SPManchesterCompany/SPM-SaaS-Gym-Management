"use strict";
// SQLite via node:sqlite. Schema mirrored in ../../database/schema.sql.
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");
const DB_PATH = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(__dirname, "..", "data", "ironworks-gym.sqlite");
let db;
function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrate(db);
  return db;
}
function migrate(d) {
  d.exec(`
  CREATE TABLE IF NOT EXISTS staff_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('manager','reception','trainer')),
    trainer_id INTEGER REFERENCES trainers(id), active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS staff_sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '', date_of_birth TEXT NOT NULL DEFAULT '', goal TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','left')),
    joined_at TEXT NOT NULL DEFAULT (date('now')), created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS trainers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, title TEXT NOT NULL, specialism TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '', years_experience INTEGER NOT NULL DEFAULT 0, rating REAL NOT NULL DEFAULT 5.0,
    certifications TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS class_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '', duration_minutes INTEGER NOT NULL, intensity TEXT NOT NULL DEFAULT 'Moderate',
    calories_estimate INTEGER NOT NULL DEFAULT 0, default_capacity INTEGER NOT NULL DEFAULT 16,
    popular INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS class_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, class_type_id INTEGER NOT NULL REFERENCES class_types(id),
    trainer_id INTEGER NOT NULL REFERENCES trainers(id), session_date TEXT NOT NULL, start_time TEXT NOT NULL,
    studio TEXT NOT NULL DEFAULT 'Main Floor', capacity INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL UNIQUE,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    session_id INTEGER NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','attended','no_show')),
    source TEXT NOT NULL DEFAULT 'desk' CHECK (source IN ('desk','member_app','waitlist_promotion')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS waitlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    session_id INTEGER NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (member_id, session_id));
  CREATE TABLE IF NOT EXISTS plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, monthly_price_pence INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT '', benefits TEXT NOT NULL DEFAULT '', popular INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS memberships (
    id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    plan_id INTEGER NOT NULL REFERENCES plans(id), status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended','cancelled')),
    started_at TEXT NOT NULL DEFAULT (date('now')), ended_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, membership_id INTEGER REFERENCES memberships(id) ON DELETE SET NULL,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE, amount_pence INTEGER NOT NULL,
    method TEXT NOT NULL DEFAULT 'card', status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid','refunded','failed')),
    paid_at TEXT NOT NULL DEFAULT (datetime('now')), note TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS workouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    workout_date TEXT NOT NULL, exercise TEXT NOT NULL, sets INTEGER NOT NULL DEFAULT 0, reps INTEGER NOT NULL DEFAULT 0,
    load_kg REAL NOT NULL DEFAULT 0, duration_minutes INTEGER NOT NULL DEFAULT 0, calories INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT, audience TEXT NOT NULL DEFAULT 'staff' CHECK (audience IN ('staff','member')),
    member_id INTEGER REFERENCES members(id) ON DELETE CASCADE, type TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE INDEX IF NOT EXISTS idx_sessions_date ON class_sessions(session_date, start_time);
  CREATE INDEX IF NOT EXISTS idx_bookings_session ON bookings(session_id, status);
  CREATE INDEX IF NOT EXISTS idx_bookings_member ON bookings(member_id, status);
  CREATE INDEX IF NOT EXISTS idx_waitlist_session ON waitlist(session_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_workouts_member ON workouts(member_id, workout_date);
  `);
}
module.exports = { getDb, DB_PATH };
