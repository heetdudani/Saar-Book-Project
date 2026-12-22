import { db, iso } from '@/lib/db.js'
import { handle, ok } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { keyRows, keyStatus } from '@/lib/store.js'
import { closeStale, usageForKey } from '@/lib/usage.js'
export const dynamic = 'force-dynamic'

// Products this account has activated, plus recent activation attempts.
export const GET = handle(async (req) => {
  const user = await requireUser(req)
  closeStale()
  const keys = keyRows('WHERE l.activated_by = ? ORDER BY l.activated_at DESC', [user.id]).map((k) => ({
    code: k.code, status: keyStatus(k), activatedAt: iso(k.activated_at), expiresAt: iso(k.expires_at),
    revokedAt: iso(k.revoked_at), revokeReason: k.revoke_reason, usage: usageForKey(k.id),
    product: { id: k.product_id, title: k.product_title, slug: k.product_slug, thumbnail: k.product_thumbnail },
  }))
  // One entry per product: access lasts until the latest expiry among its active keys
  const byProduct = {}
  for (const k of keys) {
    const cur = byProduct[k.product.id]
    const rank = (s) => ({ ACTIVATED: 3, EXPIRED: 2, REVOKED: 1 })[s] || 0
    if (!cur || rank(k.status) > rank(cur.status) || (k.status === cur.status && k.expiresAt > cur.expiresAt)) byProduct[k.product.id] = k
  }
  const attempts = db.prepare(`SELECT e.*, l.code key_code, p.title product_title FROM license_events e
    LEFT JOIN licenses l ON l.id = e.license_id LEFT JOIN products p ON p.id = l.product_id
    WHERE e.user_id = ? AND e.type IN ('ACTIVATED','ACTIVATION_FAILED') ORDER BY e.created_at DESC LIMIT 20`).all(user.id)
  return ok({
    products: Object.values(byProduct).map((k) => ({ ...k.product, status: k.status === 'ACTIVATED' ? 'ACTIVE' : k.status, expiresAt: k.expiresAt, code: k.code, revokeReason: k.revokeReason, usage: k.usage })),
    keys,
    attempts: attempts.map((a) => ({ type: a.type, reason: a.reason, code: a.key_code || a.code, product: a.product_title, at: iso(a.created_at) })),
  })
})
