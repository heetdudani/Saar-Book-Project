import { db } from '@/lib/db.js'
import { handle, body, ok, ApiError } from '@/lib/http.js'
import { requireAdmin } from '@/lib/auth.js'
import { defaultValidity } from '@/lib/db.js'
import { publish } from '@/lib/events.js'
export const dynamic = 'force-dynamic'

export const GET = handle(async (req) => {
  await requireAdmin(req)
  return ok({ defaultValidityMonths: defaultValidity() })
})

// Changing the default only affects products and keys created afterwards.
export const PUT = handle(async (req) => {
  await requireAdmin(req)
  const v = Number((await body(req)).defaultValidityMonths)
  if (!Number.isInteger(v) || v < 1 || v > 36) throw new ApiError(422, 'VALIDATION', 'Default validity must be 1–36 months.', { fields: { defaultValidityMonths: '1–36' } })
  db.prepare("INSERT INTO settings (key, value) VALUES ('default_validity_months', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(v))
  publish('settings')
  return ok({ defaultValidityMonths: v })
})
