import { db } from './db.js'
import { ApiError } from './http.js'
import { closeStale } from './usage.js'
export { closeStale }

/** Finds an order the current user may see (owner or admin). */
export function findOrder(ref, user) {
  const o = db.prepare('SELECT * FROM orders WHERE ref = ?').get(String(ref))
  if (!o || (o.user_id !== user.id && user.role !== 'ADMIN')) throw new ApiError(404, 'NOT_FOUND', 'Order not found.')
  return o
}
