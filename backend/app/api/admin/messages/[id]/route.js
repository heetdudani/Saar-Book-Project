import { db, now } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { publish } from '@/lib/events.js'
import { msgOut } from '@/lib/messages.js'
export const dynamic = 'force-dynamic'

const find = (id) => {
  const m = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(Number(id))
  if (!m) throw new ApiError(404, 'NOT_FOUND', 'Message not found.')
  return m
}

/* Body: { read: true|false } */
export const PATCH = handle(async (req, { params }) => {
  await requireAdmin(req)
  const m = find(params.id)
  const b = await body(req)
  db.prepare('UPDATE contact_messages SET read_at = ? WHERE id = ?').run(b.read === false ? null : (m.read_at || now()), m.id)
  publish('messages')
  return ok({ message: msgOut(find(m.id)) })
})

export const DELETE = handle(async (req, { params }) => {
  await requireAdmin(req)
  const m = find(params.id)
  db.prepare('DELETE FROM contact_messages WHERE id = ?').run(m.id)
  publish('messages')
  return ok({ deleted: true })
})
