import { db, now } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

// Close the software. Accepts JSON or text/plain (navigator.sendBeacon when the tab closes).
export const POST = handle(async (req) => {
  let token = ''
  try { token = JSON.parse(await req.text()).token } catch { /* ignore */ }
  const s = token && db.prepare('SELECT * FROM sessions WHERE token = ?').get(String(token))
  if (s && !s.ended_at) db.prepare("UPDATE sessions SET ended_at = ?, end_reason = 'CLOSED' WHERE id = ?").run(now(), s.id)
  if (s && !s.ended_at) publish('usage')
  return ok({ closed: true })
})
