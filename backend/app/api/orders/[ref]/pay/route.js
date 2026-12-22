import { db, now, addMonths } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { orderOut, issueKeys } from '@/lib/store.js'
import { findOrder } from '@/lib/orders.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

/*
  Simulated payment. Body: { outcome: 'success' | 'failure' | 'cancel' }
  - success: PENDING/FAILED -> PAID and exactly one key per account. Repeating the call changes nothing.
  - failure: PENDING/FAILED -> FAILED, no keys. The buyer can retry.
  - cancel:  PENDING/FAILED -> CANCELLED, no keys.
*/
export const POST = handle(async (req, { params }) => {
  const user = await requireUser(req)
  const order = findOrder(params.ref, user)
  if (order.user_id !== user.id) throw new ApiError(403, 'FORBIDDEN', 'Only the buyer can pay for this order.')
  const outcome = String((await body(req)).outcome || '')
  if (!['success', 'failure', 'cancel'].includes(outcome)) throw new ApiError(400, 'VALIDATION', 'Outcome must be success, failure or cancel.')

  const t = now()
  db.transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)
    if (o.status === 'PAID') {
      if (outcome === 'cancel') throw new ApiError(409, 'ALREADY_PAID', 'This order is already paid and cannot be cancelled.')
      return // already paid: idempotent, keys were issued once
    }
    if (o.status === 'CANCELLED') throw new ApiError(409, 'CANCELLED', 'This order was cancelled. Start a new checkout.')

    if (outcome === 'success') {
      const p = db.prepare('SELECT * FROM products WHERE id = ?').get(o.product_id)
      if (p.deleted_at || p.status !== 'PUBLISHED') throw new ApiError(409, 'NOT_FOR_SALE', 'This product is on hold, so it cannot be bought right now. You were not charged.')
      // Only one request can move the order to PAID; only that request issues keys
      const moved = db.prepare("UPDATE orders SET status = 'PAID', paid_at = ?, updated_at = ?, attempts = attempts + 1 WHERE id = ? AND status IN ('PENDING','FAILED')").run(t, t, o.id)
      if (moved.changes === 1) issueKeys({ productId: p.id, count: o.quantity, validityMonths: p.validity_months, source: 'ORDER', orderId: o.id, at: t, addMonths })
    } else {
      db.prepare('UPDATE orders SET status = ?, updated_at = ?, attempts = attempts + 1 WHERE id = ?').run(outcome === 'failure' ? 'FAILED' : 'CANCELLED', t, o.id)
    }
  })()
  publish('orders'); publish('keys')
  return ok({ order: orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id), { withKeys: true }) })
})
