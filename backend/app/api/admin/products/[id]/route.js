import { db, now } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { productOut, productRow, findProduct } from '@/lib/store.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

const save = (existing, row) => {
  if (row.status === 'PUBLISHED' && !existing.published_at) row.published_at = now()
  db.prepare(`UPDATE products SET ${Object.keys(row).map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`).run({ ...row, id: existing.id })
  publish('products')
  return productOut(findProduct(existing.id), { full: true })
}

export const GET = handle(async (req, { params }) => {
  await requireAdmin(req)
  return ok({ product: productOut(findProduct(params.id), { full: true }) })
})

// Edit. Body may include { status: 'PUBLISHED' | 'DRAFT' | 'HOLD' }
export const PUT = handle(async (req, { params }) => {
  await requireAdmin(req)
  const existing = findProduct(params.id)
  const b = await body(req)
  const status = b.status ? String(b.status).toUpperCase() : undefined
  if (status && !['DRAFT', 'PUBLISHED', 'HOLD'].includes(status)) throw new ApiError(422, 'VALIDATION', 'Unknown status.')
  return ok({ product: save(existing, productRow(b, existing, status)) })
})

// Quick status change from the list: { status }
export const PATCH = handle(async (req, { params }) => {
  await requireAdmin(req)
  const existing = findProduct(params.id)
  const status = String((await body(req)).status || '').toUpperCase()
  if (!['DRAFT', 'PUBLISHED', 'HOLD'].includes(status)) throw new ApiError(422, 'VALIDATION', 'Unknown status.')
  return ok({ product: save(existing, productRow({}, existing, status)) })
})

// Soft delete: listing disappears, orders and keys stay (and keys keep working)
export const DELETE = handle(async (req, { params }) => {
  await requireAdmin(req)
  const p = findProduct(params.id)
  db.prepare("UPDATE products SET deleted_at = ?, status = 'HOLD', updated_at = ? WHERE id = ?").run(now(), now(), p.id)
  publish('products')
  return ok({ deleted: true })
})
