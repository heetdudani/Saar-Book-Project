import { db } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { productOut } from '@/lib/store.js'
export const dynamic = 'force-dynamic'

// Storefront catalogue: published products in the order set by the admin.
export const GET = handle(async () => {
  const rows = db.prepare("SELECT * FROM products WHERE status = 'PUBLISHED' AND deleted_at IS NULL ORDER BY sort_order, id").all()
  const items = rows.map((p) => productOut(p))
  return ok({ items, categories: [...new Set(items.map((p) => p.category))].sort() })
})
