import { db, now, iso } from '@/lib/db.js'
import { handle, body, ok, fail } from '@/lib/http.js'
import { requireUser } from '@/lib/auth.js'
import { normalizeCode, keyStatus, logEvent } from '@/lib/store.js'
import { publish } from '@/lib/events.js'
import { waitSeconds, addAttempt, inWords } from '@/lib/ratelimit.js'

// 10 failed attempts within 10 minutes pauses activation for that account
const LIMIT = 10
const WINDOW = 10 * 60 * 1000
export const dynamic = 'force-dynamic'

/*
  Apply Licence Code. Body: { code, productId? }  (productId is sent from a product page)
  On failure the key is left unchanged and the reason is explained.
*/
export const POST = handle(async (req) => {
  const user = await requireUser(req)
  const b = await body(req)
  const code = normalizeCode(b.code)
  const productId = b.productId ? Number(b.productId) : null
  const key = code && db.prepare('SELECT * FROM licenses WHERE code = ?').get(code)

  const limitKey = 'activate:' + user.id
  const wait = waitSeconds(limitKey, LIMIT, WINDOW)
  if (wait) return fail(429, 'TOO_MANY_ATTEMPTS', `Too many wrong keys. Try again in ${inWords(wait)}.`, { retryAfter: wait })

  const deny = (status, reason, message, extra = {}) => {
    if (reason !== 'ALREADY_YOURS' && reason !== 'ALREADY_HAS_ACCESS') addAttempt(limitKey)
    logEvent({ licenseId: key?.id ?? null, code, type: 'ACTIVATION_FAILED', reason, userId: user.id })
    publish('keys')
    return fail(status, reason, message, extra)
  }

  if (!code) return fail(400, 'EMPTY', 'Enter a licence key.')
  if (!key) return deny(404, 'UNKNOWN_KEY', 'We could not find this licence key. Check it for typos and try again.')
  const product = db.prepare('SELECT id, title, slug FROM products WHERE id = ?').get(key.product_id)
  if (productId && key.product_id !== productId) {
    const here = db.prepare('SELECT title FROM products WHERE id = ?').get(productId)
    return deny(422, 'WRONG_PRODUCT', `This key is for ${product.title}, not ${here?.title || 'this product'}.`, { product })
  }
  const status = keyStatus(key)
  if (status === 'REVOKED') return deny(403, 'REVOKED', 'This key has been revoked by an administrator and can no longer be used.')
  if (status === 'EXPIRED') return deny(403, 'EXPIRED', `This key expired on ${new Date(key.expires_at).toDateString()}.`, { expiresAt: iso(key.expires_at) })
  if (key.activated_by === user.id) return deny(409, 'ALREADY_YOURS', `You already activated this key. ${product.title} is active on your account.`, { product })
  if (key.activated_by) return deny(409, 'ALREADY_USED', 'This key has already been used by another account.')
  if (key.assigned_email && key.assigned_email.toLowerCase() !== user.email.toLowerCase()) {
    return deny(403, 'ASSIGNED_TO_OTHER', 'This key is reserved for a different account. Sign in with the account it was issued to.')
  }

  // One active key per product per account: a second key waits until the first expires or is revoked
  const t = now()
  const activeMine = () => db.prepare(`SELECT * FROM licenses WHERE product_id = ? AND activated_by = ? AND revoked_at IS NULL AND expires_at > ?
    ORDER BY expires_at DESC LIMIT 1`).get(key.product_id, user.id, t)
  const hasAccess = (mine) => deny(409, 'ALREADY_HAS_ACCESS',
    `${product.title} is already active on your account until ${new Date(mine.expires_at).toDateString()}. You can activate another key after it expires or is revoked.`,
    { product, expiresAt: iso(mine.expires_at) })
  const mine = activeMine()
  if (mine) return hasAccess(mine)

  // Atomic claim: only one request can move the key from unused to activated,
  // and only if this account still has no other active key for the product
  const claimed = db.prepare(`UPDATE licenses SET activated_by = ?, activated_at = ?
    WHERE id = ? AND activated_by IS NULL AND revoked_at IS NULL AND expires_at > ?
      AND NOT EXISTS (SELECT 1 FROM licenses o WHERE o.product_id = ? AND o.activated_by = ? AND o.revoked_at IS NULL AND o.expires_at > ?)`)
    .run(user.id, t, key.id, t, key.product_id, user.id, t)
  if (claimed.changes !== 1) {
    const nowMine = activeMine()
    if (nowMine) return hasAccess(nowMine)
    return deny(409, 'ALREADY_USED', 'This key has just been used by another account.')
  }

  publish('keys')
  logEvent({ licenseId: key.id, type: 'ACTIVATED', userId: user.id, at: t })
  return ok({ activated: true, product, code: key.code, activatedAt: iso(t), expiresAt: iso(key.expires_at) })
})
