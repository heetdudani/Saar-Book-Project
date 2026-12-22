import { db, now, iso } from '@/lib/db.js'
import { handle, body, ok, fail, ApiError } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { keyStatus } from '@/lib/store.js'
import { closeStale, newSessionToken, deviceLabel, sessionOut, HEARTBEAT_SECONDS } from '@/lib/usage.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

/*
  Open the software. Body: { productId, force? }
  Needs an activated, valid key for the product on this account.
  Only one open session per key: if it is open on ANOTHER browser you get 409 IN_USE_ELSEWHERE,
  unless force=true, which closes the other one ("Open here instead").
  The same browser (same clientId) simply takes the session over: a reload, a second tab
  or a quick re-open is not "somewhere else".
*/
export const POST = handle(async (req) => {
  const user = await requireUser(req)
  const b = await body(req)
  const productId = Number(b.productId)
  const clientId = typeof b.clientId === 'string' ? b.clientId.slice(0, 64) : null
  const keys = db.prepare('SELECT * FROM licenses WHERE product_id = ? AND activated_by = ? ORDER BY expires_at DESC').all(productId, user.id)
  const key = keys.find((k) => keyStatus(k) === 'ACTIVATED')
  if (!key) {
    const st = keys[0] ? keyStatus(keys[0]) : null
    throw new ApiError(403, st === 'EXPIRED' ? 'EXPIRED' : st === 'REVOKED' ? 'REVOKED' : 'NO_ACCESS',
      st === 'EXPIRED' ? 'Your licence for this software has expired.' : st === 'REVOKED' ? 'Your licence for this software was revoked.' : 'Activate a licence key for this software first.')
  }
  closeStale()
  const t = now()
  const open = db.prepare('SELECT * FROM sessions WHERE license_id = ? AND ended_at IS NULL').get(key.id)
  if (open) {
    const sameBrowser = clientId && open.client_id === clientId && open.user_id === user.id
    if (!sameBrowser && !b.force) return fail(409, 'IN_USE_ELSEWHERE', 'This software is already open on another device or browser.', { session: sessionOut(open) })
    db.prepare('UPDATE sessions SET ended_at = ?, end_reason = ? WHERE id = ?').run(t, sameBrowser ? 'REOPENED' : 'REPLACED', open.id)
  }
  const token = newSessionToken()
  const id = db.prepare('INSERT INTO sessions (token, license_id, user_id, device, started_at, last_seen_at, client_id) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(token, key.id, user.id, deviceLabel(req.headers.get('user-agent') || ''), t, t, clientId).lastInsertRowid
  publish('usage')
  const product = db.prepare('SELECT id, title, slug, thumbnail FROM products WHERE id = ?').get(productId)
  return ok({ token, heartbeatSeconds: HEARTBEAT_SECONDS, session: sessionOut(db.prepare('SELECT * FROM sessions WHERE id = ?').get(id)), product, key: { code: key.code, expiresAt: iso(key.expires_at) } }, 201)
})
