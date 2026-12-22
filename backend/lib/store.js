// Core business rules: products, licence keys and their serializers.
import crypto from 'node:crypto'
import { db, now, iso, parseJson, defaultValidity } from './db.js'
import { ApiError } from './http.js'
import { usageForKey } from './usage.js'

/* ---------------- licence keys ---------------- */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I to avoid typos
const block = () => Array.from({ length: 4 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')

export function newCode() {
  let code
  do code = `SB-${block()}-${block()}-${block()}`
  while (db.prepare('SELECT 1 FROM licenses WHERE code = ?').get(code))
  return code
}

export const normalizeCode = (c) => String(c || '').trim().toUpperCase().replace(/\s+/g, '')

/** UNUSED | ACTIVATED | EXPIRED | REVOKED (revoked and expired win over activated) */
export function keyStatus(l, t = now()) {
  if (l.revoked_at) return 'REVOKED'
  if (l.expires_at <= t) return 'EXPIRED'
  if (l.activated_by) return 'ACTIVATED'
  return 'UNUSED'
}

export function logEvent({ licenseId = null, code = null, type, reason = null, userId = null, at = now() }) {
  db.prepare('INSERT INTO license_events (license_id, code, type, reason, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(licenseId, code, type, reason, userId, at)
}

/** Inserts keys inside an existing transaction. Returns the new rows. */
export function issueKeys({ productId, count, validityMonths, source, orderId = null, issuedBy = null, assignedEmails = [], at = now(), addMonths }) {
  const insert = db.prepare(`INSERT INTO licenses (code, product_id, source, order_id, issued_by, assigned_email, issued_at, expires_at)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  const ids = []
  for (let i = 0; i < count; i++) {
    const email = assignedEmails[i] ? String(assignedEmails[i]).trim().toLowerCase() : null
    const id = insert.run(newCode(), productId, source, orderId, issuedBy, email, at, addMonths(at, validityMonths)).lastInsertRowid
    logEvent({ licenseId: id, type: 'ISSUED', userId: issuedBy, reason: source === 'ORDER' ? `Order` : email ? `Assigned to ${email}` : null, at })
    ids.push(id)
  }
  return ids
}

const KEY_SQL = `
  SELECT l.*, p.title product_title, p.slug product_slug, p.thumbnail product_thumbnail,
         o.ref order_ref, buyer.name buyer_name, buyer.email buyer_email,
         adm.name issuer_name, adm.email issuer_email,
         act.name activator_name, act.email activator_email,
         rev.name revoker_name
  FROM licenses l
  JOIN products p ON p.id = l.product_id
  LEFT JOIN orders o ON o.id = l.order_id
  LEFT JOIN users buyer ON buyer.id = o.user_id
  LEFT JOIN users adm ON adm.id = l.issued_by
  LEFT JOIN users act ON act.id = l.activated_by
  LEFT JOIN users rev ON rev.id = l.revoked_by`

export const keyRows = (where = '', args = []) => db.prepare(`${KEY_SQL} ${where}`).all(...args)
export const keyRow = (id) => db.prepare(`${KEY_SQL} WHERE l.id = ?`).get(id)

/** Full key view (admin). */
export function keyOut(l) {
  return {
    id: l.id, code: l.code, status: keyStatus(l), source: l.source,
    product: { id: l.product_id, title: l.product_title, slug: l.product_slug, thumbnail: l.product_thumbnail },
    issuedAt: iso(l.issued_at), expiresAt: iso(l.expires_at),
    order: l.order_ref ? { ref: l.order_ref, buyer: { name: l.buyer_name, email: l.buyer_email } } : null,
    issuedBy: l.issuer_email ? { name: l.issuer_name, email: l.issuer_email } : null,
    assignedEmail: l.assigned_email,
    activatedBy: l.activated_by ? { id: l.activated_by, name: l.activator_name, email: l.activator_email } : null,
    activatedAt: iso(l.activated_at),
    revokedAt: iso(l.revoked_at), revokedBy: l.revoker_name || null, revokeReason: l.revoke_reason,
    usage: l.activated_by ? usageForKey(l.id) : { inUse: false, last: null },
  }
}

/* ---------------- products ---------------- */

export function productOut(p, { full = false } = {}) {
  if (!p) return null
  const base = {
    id: p.id, slug: p.slug, title: p.title, shortDescription: p.short_description, category: p.category, audience: p.audience,
    tags: parseJson(p.tags), thumbnail: p.thumbnail, price: p.price, rating: p.rating, reviewCount: p.review_count,
    validityMonths: p.validity_months, status: p.status, sortOrder: p.sort_order,
    listed: p.status === 'PUBLISHED' && !p.deleted_at, purchasable: p.status === 'PUBLISHED' && !p.deleted_at, deleted: Boolean(p.deleted_at),
  }
  if (!full) return base
  return {
    ...base, description: p.description, features: parseJson(p.features), screenshots: parseJson(p.screenshots),
    reviews: parseJson(p.reviews), createdAt: iso(p.created_at), updatedAt: iso(p.updated_at), publishedAt: iso(p.published_at),
  }
}

// Length limits for a product's title and URL slug (the editor uses the same numbers)
export const TITLE_MAX = 80
export const SLUG_MAX = 60
export const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const strList = (v) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [])
const reviewList = (v) => (Array.isArray(v) ? v
  .map((r) => ({ name: String(r?.name || '').trim(), rating: Math.min(5, Math.max(1, Math.round(Number(r?.rating) || 5))), text: String(r?.text || '').trim() }))
  .filter((r) => r.name && r.text) : [])

/**
 * Builds a product row from admin input.
 * - Drafts only need a title.
 * - Publishing (or saving a published product) requires every field, so customers never see a half-filled page.
 */
export function productRow(input, existing = null, targetStatus) {
  const pick = (k, col, d = '') => (input[k] !== undefined ? input[k] : existing ? existing[col] : d)
  const row = {
    title: String(pick('title', 'title')).trim(),
    short_description: String(pick('shortDescription', 'short_description')).trim(),
    description: String(pick('description', 'description')).trim(),
    category: String(pick('category', 'category')).trim(),
    audience: String(pick('audience', 'audience')).trim(),
    tags: input.tags !== undefined ? JSON.stringify(strList(input.tags)) : existing?.tags ?? '[]',
    features: input.features !== undefined ? JSON.stringify(strList(input.features)) : existing?.features ?? '[]',
    screenshots: input.screenshots !== undefined ? JSON.stringify(strList(input.screenshots)) : existing?.screenshots ?? '[]',
    reviews: input.reviews !== undefined ? JSON.stringify(reviewList(input.reviews)) : existing?.reviews ?? '[]',
    thumbnail: String(pick('thumbnail', 'thumbnail', '') || '').trim() || null,
    price: Number(pick('price', 'price', 0)),
    rating: Number(pick('rating', 'rating', 0)),
    review_count: Number(pick('reviewCount', 'review_count', 0)),
    validity_months: Number(pick('validityMonths', 'validity_months', defaultValidity())),
    status: targetStatus || existing?.status || 'DRAFT',
    updated_at: now(),
  }
  row.slug = slugify(input.slug || existing?.slug || row.title)

  const errors = {}
  if (!row.title) errors.title = 'Title is required.'
  else if (row.title.length > TITLE_MAX) errors.title = `Title can be at most ${TITLE_MAX} characters.`
  if (!row.slug) errors.slug = 'URL slug is required.'
  else if (row.slug.length > SLUG_MAX) errors.slug = `URL slug can be at most ${SLUG_MAX} characters.`
  const clash = row.slug && db.prepare('SELECT id FROM products WHERE slug = ?').get(row.slug)
  if (clash && clash.id !== existing?.id) errors.slug = 'Another product already uses this URL.'
  // Numbers must always be sane, even for drafts
  if (!Number.isInteger(row.price) || row.price < 0) errors.price = 'Price must be a whole number of rupees.'
  if (Number.isNaN(row.rating) || row.rating < 0 || row.rating > 5) errors.rating = 'Rating must be between 0 and 5.'
  if (!Number.isInteger(row.review_count) || row.review_count < 0) errors.reviewCount = 'Review count must be 0 or more.'
  if (!Number.isInteger(row.validity_months) || row.validity_months < 1 || row.validity_months > 36) errors.validityMonths = 'Licence duration must be 1–36 months.'

  if (row.status === 'PUBLISHED') {
    if (row.short_description.length < 10) errors.shortDescription = 'Add a short description (at least 10 characters).'
    if (row.short_description.length > 180) errors.shortDescription = 'Keep the short description under 180 characters.'
    if (row.description.length < 40) errors.description = 'Add a full description (at least 40 characters).'
    if (!row.category) errors.category = 'Choose a category.'
    if (!row.audience) errors.audience = 'Say who the software is for.'
    if (!parseJson(row.tags).length) errors.tags = 'Add at least one tag.'
    if (!parseJson(row.features).length) errors.features = 'Add at least one key feature.'
    if (!row.thumbnail) errors.thumbnail = 'Upload a thumbnail.'
    if (!parseJson(row.screenshots).length) errors.screenshots = 'Add at least one screenshot.'
    if (!(row.price > 0)) errors.price = errors.price || 'Price must be more than ₹0 to publish.'
  }
  if (Object.keys(errors).length) {
    throw new ApiError(422, 'VALIDATION', row.status === 'PUBLISHED' ? 'Fix these fields before publishing.' : 'Please fix the highlighted fields.', { fields: errors })
  }
  return row
}

export function findProduct(id) {
  const p = db.prepare('SELECT * FROM products WHERE id = ? AND deleted_at IS NULL').get(Number(id))
  if (!p) throw new ApiError(404, 'NOT_FOUND', 'Product not found.')
  return p
}

/* ---------------- orders ---------------- */

export function orderOut(o, { withKeys = false } = {}) {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(o.product_id)
  const out = {
    ref: o.ref, status: o.status, quantity: o.quantity, unitPrice: o.unit_price, total: o.total, attempts: o.attempts,
    createdAt: iso(o.created_at), paidAt: iso(o.paid_at),
    product: { id: p.id, slug: p.slug, title: p.title, thumbnail: p.thumbnail, validityMonths: p.validity_months, purchasable: p.status === 'PUBLISHED' && !p.deleted_at },
  }
  if (withKeys) {
    out.keys = keyRows('WHERE l.order_id = ? ORDER BY l.id', [o.id]).map((k) => ({
      code: k.code, status: keyStatus(k), expiresAt: iso(k.expires_at), issuedAt: iso(k.issued_at),
      activatedBy: k.activated_by ? { name: k.activator_name } : null, activatedAt: iso(k.activated_at),
      usage: k.activated_by ? usageForKey(k.id) : { inUse: false, last: null },
    }))
  }
  return out
}

export function newOrderRef() {
  const year = new Date().getFullYear()
  let ref
  do ref = `SB-${year}-${String(crypto.randomInt(100000, 999999))}`
  while (db.prepare('SELECT 1 FROM orders WHERE ref = ?').get(ref))
  return ref
}
