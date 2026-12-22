import { db, now } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { newOrderRef, orderOut } from '@/lib/store.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

export const MAX_QUANTITY = 100

/*
  Step 1 of checkout: create a PENDING order.
  Body: { productId, quantity, idempotencyKey }
  The same idempotencyKey always returns the same order (double-clicks and refreshes are safe).
*/
export const POST = handle(async (req) => {
  const user = await requireUser(req)
  const b = await body(req)
  const quantity = Number(b.quantity)
  const key = String(b.idempotencyKey || '').slice(0, 80)
  if (!key) throw new ApiError(400, 'VALIDATION', 'Missing idempotencyKey.')
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new ApiError(422, 'BAD_QUANTITY', `Choose a whole number of accounts between 1 and ${MAX_QUANTITY}.`)
  }

  const existing = db.prepare('SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ?').get(user.id, key)
  if (existing) {
    if (existing.product_id !== Number(b.productId) || existing.quantity !== quantity) throw new ApiError(409, 'KEY_REUSED', 'This checkout was already started with different details.')
    return ok({ order: orderOut(existing) })
  }

  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(b.productId))
  if (!p || p.deleted_at || p.status !== 'PUBLISHED') throw new ApiError(409, 'NOT_FOR_SALE', 'This product is not available for purchase right now.')

  const t = now()
  const id = db.prepare(`INSERT INTO orders (ref, user_id, product_id, quantity, unit_price, total, status, idempotency_key, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`)
    .run(newOrderRef(), user.id, p.id, quantity, p.price, p.price * quantity, key, t, t).lastInsertRowid
  publish('orders')
  return ok({ order: orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(id)) }, 201)
})
