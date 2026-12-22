import { db } from '@/lib/db.js'
import { handle, ok, ApiError } from '@/lib/http.js'
import { getUser } from '@/lib/auth.js'
import { productOut, keyRows, keyStatus } from '@/lib/store.js'
import { iso } from '@/lib/db.js'
import { closeStale, usageForKey } from '@/lib/usage.js'
export const dynamic = 'force-dynamic'

/*
  Published products: full page.
  On hold or deleted (after being published): a minimal page so customers with a code can still activate it.
  Drafts: admins only (preview).
*/
export const GET = handle(async (req, { params }) => {
  const p = db.prepare('SELECT * FROM products WHERE slug = ?').get(params.slug)
  const user = await getUser(req)
  const isAdmin = user?.role === 'ADMIN'
  if (!p) throw new ApiError(404, 'NOT_FOUND', 'Product not found.')
  const everPublished = Boolean(p.published_at)
  if (!isAdmin && (p.status === 'DRAFT' && !everPublished)) throw new ApiError(404, 'NOT_FOUND', 'Product not found.')

  let product = productOut(p, { full: true })
  if (!isAdmin && !product.listed) {
    // Hidden listing: only what is needed to apply a code
    product = { id: p.id, slug: p.slug, title: p.title, thumbnail: p.thumbnail, listed: false, purchasable: false, deleted: Boolean(p.deleted_at), validityMonths: p.validity_months }
  }

  // The signed-in user's access to this product (keys they activated)
  let access = null
  if (user) {
    closeStale()
    const mine = keyRows('WHERE l.product_id = ? AND l.activated_by = ? ORDER BY l.expires_at DESC', [p.id, user.id])
    if (mine.length) {
      const active = mine.filter((k) => keyStatus(k) === 'ACTIVATED')
      const best = active[0] || mine[0]
      access = { status: active.length ? 'ACTIVE' : keyStatus(best), expiresAt: iso(best.expires_at), code: best.code, keys: mine.length, usage: usageForKey(best.id) }
    }
  }
  return ok({ product, access })
})
