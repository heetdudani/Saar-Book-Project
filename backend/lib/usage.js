// Extra feature: software usage sessions (open / close), one open session per key at a time.
import crypto from 'node:crypto'
import { db, now, iso } from './db.js'
import { publish } from './events.js'

export const HEARTBEAT_SECONDS = 30
export const TIMEOUT_MS = 90 * 1000 // no heartbeat for 90s = closed

export const newSessionToken = () => crypto.randomBytes(24).toString('hex')

/** Closes sessions whose software stopped sending heartbeats. */
export function closeStale() {
  const cutoff = now() - TIMEOUT_MS
  const rows = db.prepare('SELECT id, last_seen_at FROM sessions WHERE ended_at IS NULL AND last_seen_at < ?').all(cutoff)
  const end = db.prepare("UPDATE sessions SET ended_at = ?, end_reason = 'TIMEOUT' WHERE id = ?")
  for (const r of rows) end.run(r.last_seen_at + TIMEOUT_MS, r.id)
  // Keys that expired (or were revoked) while the software was open: close it now
  const t = now()
  const dead = db.prepare(`SELECT s.id, CASE WHEN l.revoked_at IS NOT NULL THEN 'REVOKED' ELSE 'EXPIRED' END reason
    FROM sessions s JOIN licenses l ON l.id = s.license_id
    WHERE s.ended_at IS NULL AND (l.revoked_at IS NOT NULL OR l.expires_at <= ?)`).all(t)
  const endWith = db.prepare('UPDATE sessions SET ended_at = ?, end_reason = ? WHERE id = ?')
  for (const d of dead) endWith.run(t, d.reason, d.id)
  if (rows.length || dead.length) publish('usage')
  return rows.length + dead.length
}

export function endSessionsForKey(licenseId, reason) {
  const r = db.prepare('UPDATE sessions SET ended_at = ?, end_reason = ? WHERE license_id = ? AND ended_at IS NULL').run(now(), reason, licenseId)
  if (r.changes) publish('usage')
}

export const sessionOut = (s) => ({
  id: s.id, device: s.device, startedAt: iso(s.started_at), lastSeenAt: iso(s.last_seen_at),
  endedAt: iso(s.ended_at), endReason: s.end_reason, inUse: !s.ended_at,
  minutes: Math.max(1, Math.round(((s.ended_at || now()) - s.started_at) / 60000)),
})

/** { inUse, last } usage summary for one key. */
export function usageForKey(licenseId) {
  const last = db.prepare('SELECT * FROM sessions WHERE license_id = ? ORDER BY started_at DESC LIMIT 1').get(licenseId)
  return { inUse: Boolean(last && !last.ended_at), last: last ? sessionOut(last) : null }
}

export function deviceLabel(ua = '') {
  const os = /Windows/i.test(ua) ? 'Windows' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Mac/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Unknown'
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  return `${br} on ${os}`
}
