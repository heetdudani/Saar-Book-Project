import { db, iso } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { msgOut } from '@/lib/messages.js'
export const dynamic = 'force-dynamic'

/* Admin: messages from the Contact page. ?status=unread|read, ?q=search */
export const GET = handle(async (req) => {
  await requireAdmin(req)
  const p = new URL(req.url).searchParams
  const q = (p.get('q') || '').trim().toLowerCase()
  const status = p.get('status')
  let rows = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all()
  const unread = rows.filter((m) => !m.read_at).length
  if (status === 'unread') rows = rows.filter((m) => !m.read_at)
  if (status === 'read') rows = rows.filter((m) => m.read_at)
  if (q) rows = rows.filter((m) => [m.name, m.email, m.organisation, m.message, m.phone].some((v) => (v || '').toLowerCase().includes(q)))
  return ok({ items: rows.map(msgOut), unread, total: unread + db.prepare('SELECT COUNT(*) c FROM contact_messages WHERE read_at IS NOT NULL').get().c })
})
