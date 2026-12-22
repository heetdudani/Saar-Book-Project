import { handle, ok } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { orderOut } from '@/lib/store.js'
import { findOrder, closeStale } from '@/lib/orders.js'
export const dynamic = 'force-dynamic'

export const GET = handle(async (req, { params }) => {
  const user = await requireUser(req)
  closeStale()
  return ok({ order: orderOut(findOrder(params.ref, user), { withKeys: true }) })
})
