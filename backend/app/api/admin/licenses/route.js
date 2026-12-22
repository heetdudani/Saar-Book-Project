import { db, now, addMonths, defaultValidity } from '@/lib/db.js'
import { handle, body, ok, ApiError, toCsv, csvResponse } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { keyRows, keyOut, issueKeys } from '@/lib/store.js'
import { closeStale } from '@/lib/usage.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

// ?q=code or user&productId=&status=UNUSED|ACTIVATED|EXPIRED|REVOKED&source=ORDER|MANUAL&format=csv
export const GET = handle(async (req) => {
  await requireAdmin(req)
  closeStale()
  const p = new URL(req.url).searchParams
  const q = (p.get('q') || '').toLowerCase()
  const rows = keyRows('ORDER BY l.issued_at DESC, l.id DESC').map(keyOut).filter((k) =>
    (!p.get('productId') || k.product.id === Number(p.get('productId'))) &&
    (!p.get('status') || k.status === p.get('status')) &&
    (!p.get('source') || k.source === p.get('source')) &&
    (!p.get('inUse') || k.usage.inUse) &&
    (!q || [k.code, k.assignedEmail, k.activatedBy?.name, k.activatedBy?.email, k.order?.buyer.name, k.order?.buyer.email, k.order?.ref]
      .some((v) => (v || '').toLowerCase().includes(q))))
  if (p.get('format') === 'csv') {
    return csvResponse('licence-keys.csv', toCsv(rows, [
      { label: 'Code', value: 'code' }, { label: 'Product', value: (r) => r.product.title }, { label: 'Status', value: 'status' },
      { label: 'Issued', value: 'issuedAt' }, { label: 'Expires', value: 'expiresAt' }, { label: 'Source', value: 'source' },
      { label: 'Order', value: (r) => r.order?.ref }, { label: 'Buyer', value: (r) => r.order?.buyer.email },
      { label: 'Issued by admin', value: (r) => r.issuedBy?.email }, { label: 'Assigned to', value: 'assignedEmail' },
      { label: 'Activated by', value: (r) => r.activatedBy?.email }, { label: 'Activated at', value: 'activatedAt' },
      { label: 'Revoked at', value: 'revokedAt' }, { label: 'Revoke reason', value: 'revokeReason' },
      { label: 'In use now', value: (r) => (r.usage.inUse ? 'yes' : 'no') }, { label: 'Last opened', value: (r) => r.usage.last?.startedAt }, { label: 'Last closed', value: (r) => r.usage.last?.endedAt },
    ]))
  }
  const counts = { UNUSED: 0, ACTIVATED: 0, EXPIRED: 0, REVOKED: 0 }
  keyRows().map(keyOut).forEach((k) => counts[k.status]++)
  return ok({ items: rows, counts })
})

/*
  Manual issue. Body: { productId, count, validityMonths?, assignedEmails?: [] }
  assignedEmails[i] (optional) reserves key i for that account.
*/
export const POST = handle(async (req) => {
  const admin = await requireAdmin(req)
  const b = await body(req)
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(b.productId))
  if (!product) throw new ApiError(422, 'VALIDATION', 'Choose a product.', { fields: { productId: 'Required' } })
  const emails = (Array.isArray(b.assignedEmails) ? b.assignedEmails : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean)
  const given = (v) => v !== undefined && v !== null && v !== ''
  const count = given(b.count) ? Number(b.count) : (emails.length || 1)
  const validity = given(b.validityMonths) ? Number(b.validityMonths) : (product.validity_months || defaultValidity())
  const fields = {}
  if (!Number.isInteger(count) || count < 1 || count > 200) fields.count = 'Choose 1–200 keys.'
  if (!Number.isInteger(validity) || validity < 1 || validity > 36) fields.validityMonths = 'Validity must be 1–36 months.'
  if (emails.length > count) fields.assignedEmails = `You listed ${emails.length} accounts for ${count} keys.`
  const bad = emails.find((e) => !/^\S+@\S+\.\S+$/.test(e))
  if (bad) fields.assignedEmails = `“${bad}” is not a valid email.`
  if (Object.keys(fields).length) throw new ApiError(422, 'VALIDATION', 'Please fix the highlighted fields.', { fields })

  const ids = db.transaction(() => issueKeys({ productId: product.id, count, validityMonths: validity, source: 'MANUAL', issuedBy: admin.id, assignedEmails: emails, at: now(), addMonths }))()
  publish('keys')
  return ok({ items: ids.map((id) => keyOut(keyRows('WHERE l.id = ?', [id])[0])) }, 201)
})
