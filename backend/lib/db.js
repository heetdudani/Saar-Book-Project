import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
export const DATA_DIR = path.join(ROOT, 'data')
export const UPLOAD_DIR = path.join(ROOT, 'uploads')
export const DB_FILE = path.join(DATA_DIR, 'store.db')

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  const db = new Database(DB_FILE)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(fs.readFileSync(path.join(ROOT, 'lib', 'schema.sql'), 'utf8'))
  // Small upgrades for databases made by an older version
  const cols = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name)
  if (!cols.includes('client_id')) db.exec('ALTER TABLE sessions ADD COLUMN client_id TEXT')
  return db
}

// Keep one connection across hot reloads in dev
const g = globalThis
export const db = g.__edubrightDb || (g.__edubrightDb = open())

export const now = () => Date.now()

/** Calendar months: 10 Jan 10:00 + 3 = 10 Apr 10:00. Clamps to the month end (31 Jan + 1 = 28/29 Feb). */
export function addMonths(ms, months) {
  const d = new Date(ms)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return d.getTime()
}

export function getSetting(key, fallback) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
  return row ? row.value : fallback
}
export const defaultValidity = () => Number(getSetting('default_validity_months', 3)) || 3

export const iso = (ms) => (ms == null ? null : new Date(ms).toISOString())
export const parseJson = (s, fallback = []) => { try { return JSON.parse(s) } catch { return fallback } }
