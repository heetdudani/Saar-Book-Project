import { db, iso } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
export const dynamic = 'force-dynamic'

export const GET = handle(async (req) => {
  await requireAdmin(req)
  const q = (new URL(req.url).searchParams.get('q') || '').toLowerCase()
  const rows = db.prepare(`SELECT u.*,
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id AND o.status = 'PAID') orders,
      (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.user_id = u.id AND o.status = 'PAID') spent,
      (SELECT COUNT(*) FROM licenses l WHERE l.activated_by = u.id) activated
    FROM users u ORDER BY u.created_at DESC`).all()
  return ok({
    items: rows.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)).map((u) => ({
      id: u.id, name: u.name, email: u.email, role: u.role, createdAt: iso(u.created_at), lastLoginAt: iso(u.last_login_at),
      orders: u.orders, spent: u.spent, activatedKeys: u.activated,
    })),
  })
})
