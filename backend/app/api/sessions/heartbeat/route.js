import { db, now, iso } from '@/lib/db.js'
import { handle, body, ok } from '@/lib/http.js'
import { keyStatus } from '@/lib/store.js'
import { TIMEOUT_MS } from '@/lib/usage.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

// Sent by the open software every ~30s. Returns ACTIVE or ENDED with a reason.
export const POST = handle(async (req) => {
  const { token } = await body(req)
  const s = db.prepare('SELECT * FROM sessions WHERE token = ?').get(String(token || ''))
  if (!s) return ok({ status: 'ENDED', reason: 'UNKNOWN' })
  const t = now()
  if (!s.ended_at && t - s.last_seen_at > TIMEOUT_MS) {
    db.prepare("UPDATE sessions SET ended_at = ?, end_reason = 'TIMEOUT' WHERE id = ?").run(s.last_seen_at + TIMEOUT_MS, s.id)
    publish('usage')
    return ok({ status: 'ENDED', reason: 'TIMEOUT' })
  }
  if (s.ended_at) return ok({ status: 'ENDED', reason: s.end_reason, endedAt: iso(s.ended_at) })
  const key = db.prepare('SELECT * FROM licenses WHERE id = ?').get(s.license_id)
  const st = keyStatus(key)
  if (st === 'EXPIRED' || st === 'REVOKED') {
    db.prepare('UPDATE sessions SET ended_at = ?, end_reason = ? WHERE id = ?').run(t, st, s.id)
    publish('usage')
    return ok({ status: 'ENDED', reason: st })
  }
  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(t, s.id)
  return ok({ status: 'ACTIVE', startedAt: iso(s.started_at), lastSeenAt: iso(t) })
})
