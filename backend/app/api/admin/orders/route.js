import { db } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { orderOut } from '@/lib/store.js'
export const dynamic = 'force-dynamic'

// ?q=ref/buyer&status=
export const GET = handle(async (req) => {
  await requireAdmin(req)
  const p = new URL(req.url).searchParams
  const q = (p.get('q') || '').toLowerCase()
  const rows = db.prepare('SELECT o.*, u.name buyer_name, u.email buyer_email FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC').all()
  const items = rows
    .filter((o) => (!p.get('status') || o.status === p.get('status')) && (!q || [o.ref, o.buyer_name, o.buyer_email].some((v) => v.toLowerCase().includes(q))))
    .map((o) => {
      const out = orderOut(o, { withKeys: true })
      return { ...out, buyer: { name: o.buyer_name, email: o.buyer_email }, keySummary: { total: out.keys.length, activated: out.keys.filter((k) => k.status === 'ACTIVATED').length, unused: out.keys.filter((k) => k.status === 'UNUSED').length } }
    })
  return ok({ items })
})
