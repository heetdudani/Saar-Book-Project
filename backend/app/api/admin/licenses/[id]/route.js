import { db, now, iso } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { keyRow, keyOut, logEvent } from '@/lib/store.js'
import { closeStale, endSessionsForKey, sessionOut } from '@/lib/usage.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

const find = (id) => {
  const k = keyRow(Number(id))
  if (!k) throw new ApiError(404, 'NOT_FOUND', 'Key not found.')
  return k
}

export const GET = handle(async (req, { params }) => {
  await requireAdmin(req)
  closeStale()
  const k = find(params.id)
  const events = db.prepare(`SELECT e.*, u.name user_name, u.email user_email, u.role user_role FROM license_events e
    LEFT JOIN users u ON u.id = e.user_id WHERE e.license_id = ? ORDER BY e.created_at, e.id`).all(k.id)
  const sessions = db.prepare('SELECT * FROM sessions WHERE license_id = ? ORDER BY started_at DESC LIMIT 100').all(k.id).map(sessionOut)
  return ok({
    key: keyOut(k), sessions,
    events: events.map((e) => ({ type: e.type, reason: e.reason, at: iso(e.created_at), user: e.user_email ? { name: e.user_name, email: e.user_email, role: e.user_role } : null })),
  })
})

// { action: 'revoke', reason }
export const PATCH = handle(async (req, { params }) => {
  const admin = await requireAdmin(req)
  const k = find(params.id)
  const b = await body(req)
  if (b.action !== 'revoke') throw new ApiError(400, 'BAD_ACTION', 'Only “revoke” is supported.')
  if (k.revoked_at) throw new ApiError(409, 'ALREADY_REVOKED', 'This key is already revoked.')
  const reason = String(b.reason || 'Revoked by admin').slice(0, 200)
  const t = now()
  db.prepare('UPDATE licenses SET revoked_at = ?, revoked_by = ?, revoke_reason = ? WHERE id = ?').run(t, admin.id, reason, k.id)
  endSessionsForKey(k.id, 'REVOKED')
  logEvent({ licenseId: k.id, type: 'REVOKED', reason, userId: admin.id, at: t })
  publish('keys')
  return ok({ key: keyOut(find(k.id)) })
})
