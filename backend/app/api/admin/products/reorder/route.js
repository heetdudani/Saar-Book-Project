import { db, now } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

// Body: { ids: [3, 1, 2, ...] } — the full list in its new order
export const PUT = handle(async (req) => {
  await requireAdmin(req)
  const ids = (await body(req)).ids
  const all = db.prepare('SELECT id FROM products WHERE deleted_at IS NULL').all().map((r) => r.id)
  if (!Array.isArray(ids) || ids.length !== all.length || !all.every((id) => ids.includes(id))) {
    throw new ApiError(422, 'VALIDATION', 'Send every product id exactly once.')
  }
  const set = db.prepare('UPDATE products SET sort_order = ?, updated_at = ? WHERE id = ?')
  const t = now()
  db.transaction(() => ids.forEach((id, i) => set.run(i + 1, t, id)))()
  publish('products')
  return ok({ saved: true })
})
