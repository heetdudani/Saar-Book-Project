import { db, now } from '@/lib/db.js'
import { handle, body, ok } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { productOut, productRow } from '@/lib/store.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

// ?q=title&category=&audience=&status=
export const GET = handle(async (req) => {
  await requireAdmin(req)
  const p = new URL(req.url).searchParams
  const rows = db.prepare(`SELECT pr.*,
      (SELECT COUNT(*) FROM licenses l WHERE l.product_id = pr.id) key_count,
      (SELECT COUNT(*) FROM orders o WHERE o.product_id = pr.id AND o.status = 'PAID') order_count
    FROM products pr WHERE pr.deleted_at IS NULL ORDER BY pr.sort_order, pr.id`).all()
  const q = (p.get('q') || '').toLowerCase()
  const items = rows
    .filter((r) => (!q || r.title.toLowerCase().includes(q)) && (!p.get('category') || r.category === p.get('category'))
      && (!p.get('audience') || r.audience === p.get('audience')) && (!p.get('status') || r.status === p.get('status')))
    .map((r) => ({ ...productOut(r), keyCount: r.key_count, orderCount: r.order_count, updatedAt: new Date(r.updated_at).toISOString() }))
  const uniq = (k) => [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort()
  return ok({ items, categories: uniq('category'), audiences: uniq('audience'), total: rows.length })
})

// Body: product fields + { publish: true } to publish straight away
export const POST = handle(async (req) => {
  await requireAdmin(req)
  const b = await body(req)
  const row = productRow(b, null, b.publish ? 'PUBLISHED' : 'DRAFT')
  const t = now()
  row.created_at = t
  row.published_at = row.status === 'PUBLISHED' ? t : null
  row.sort_order = (db.prepare('SELECT MAX(sort_order) m FROM products').get().m ?? 0) + 1
  const cols = Object.keys(row)
  const id = db.prepare(`INSERT INTO products (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`).run(row).lastInsertRowid
  publish('products')
  return ok({ product: productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(id), { full: true }) }, 201)
})
