import { db, iso } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { keyRows, keyOut } from '@/lib/store.js'
import { closeStale } from '@/lib/usage.js'
export const dynamic = 'force-dynamic'

export const GET = handle(async (req) => {
  await requireAdmin(req)
  closeStale()
  const keys = keyRows().map(keyOut)
  const byStatus = { UNUSED: 0, ACTIVATED: 0, EXPIRED: 0, REVOKED: 0 }
  keys.forEach((k) => byStatus[k.status]++)
  const orders = db.prepare('SELECT status, COUNT(*) n, COALESCE(SUM(total), 0) total FROM orders GROUP BY status').all()
  const products = db.prepare('SELECT status, COUNT(*) n FROM products WHERE deleted_at IS NULL GROUP BY status').all()
  const events = db.prepare(`SELECT e.*, u.name user_name, l.code key_code, p.title product_title FROM license_events e
    LEFT JOIN users u ON u.id = e.user_id LEFT JOIN licenses l ON l.id = e.license_id LEFT JOIN products p ON p.id = l.product_id
    ORDER BY e.created_at DESC, e.id DESC LIMIT 12`).all()
  const recentOrders = db.prepare(`SELECT o.ref, o.status, o.quantity, o.total, o.created_at, u.name buyer, p.title product FROM orders o
    JOIN users u ON u.id = o.user_id JOIN products p ON p.id = o.product_id ORDER BY o.created_at DESC LIMIT 6`).all()
  const inUse = db.prepare(`SELECT s.started_at, u.name user_name, p.title product, l.code FROM sessions s
    JOIN users u ON u.id = s.user_id JOIN licenses l ON l.id = s.license_id JOIN products p ON p.id = l.product_id
    WHERE s.ended_at IS NULL ORDER BY s.started_at DESC`).all()
  return ok({
    inUse: inUse.map((r) => ({ user: r.user_name, product: r.product, code: r.code, since: iso(r.started_at) })),
    keys: byStatus, totalKeys: keys.length,
    orders: Object.fromEntries(orders.map((o) => [o.status, { count: o.n, total: o.total }])),
    products: Object.fromEntries(products.map((p) => [p.status, p.n])),
    events: events.map((e) => ({ type: e.type, reason: e.reason, user: e.user_name, code: e.key_code || e.code, product: e.product_title, at: iso(e.created_at) })),
    recentOrders: recentOrders.map((o) => ({ ...o, createdAt: iso(o.created_at) })),
  })
})
