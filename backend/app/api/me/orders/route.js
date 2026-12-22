import { db } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { orderOut } from '@/lib/store.js'
import { closeStale } from '@/lib/usage.js'
export const dynamic = 'force-dynamic'

export const GET = handle(async (req) => {
  const user = await requireUser(req)
  closeStale()
  const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(user.id)
  return ok({ orders: rows.map((o) => orderOut(o, { withKeys: true })) })
})
